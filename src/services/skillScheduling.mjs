import { buildRound, shuffle, keyPair, keyMatchup } from '../utils.js';

export const PLAY_FORMATS = {
  standard: { label: 'Standard Rotation', help: 'Rotate partners and opponents without using skill levels.' },
  balanced: { label: 'Balanced Mix', help: 'Create A+B teams against A+B teams whenever possible.' },
  grouped: { label: 'Group by Level', help: 'Keep A players and B players on separate courts whenever possible.' }
};
const count = (map, a, b) => map.get(keyPair(a.id, b.id)) || 0;
const less = (a, b) => !b || a.some((x, i) => x !== b[i] && a.slice(0, i).every((v, j) => v === b[j]) && x < b[i]);
export function composition(a, b, format) {
  if (format === 'balanced') {
    const mixed = Math.min(Math.floor(a / 2), Math.floor(b / 2));
    a -= mixed * 2; b -= mixed * 2;
    return { balanced: mixed, a: Math.floor(a / 4), b: Math.floor(b / 4), overflow: (a % 4 + b % 4) / 4 };
  }
  return { balanced: 0, a: Math.floor(a / 4), b: Math.floor(b / 4), overflow: (a % 4 + b % 4) / 4 };
}
function quality(a, b, format) {
  const c = composition(a, b, format);
  return format === 'balanced' ? c.balanced : c.a + c.b;
}

// Only the boundary tie class may change: sit count, then consecutive sit-out
// status strictly outrank court composition. No level receives preferential rest.
function eligibleActive(roster, slots, index, format, rng) {
  const n = roster.length - slots;
  if (!n) return { active: roster.slice(), sitOut: [] };
  const rank = p => [p.sitOuts || 0, p.lastSatRound === index - 1 ? 1 : 0];
  const sorted = shuffle(roster, rng).sort((a,b) => rank(a)[0]-rank(b)[0] || rank(a)[1]-rank(b)[1]);
  const boundary = rank(sorted[n-1]);
  const tied = p => rank(p).every((v,i) => v === boundary[i]);
  const fixed = sorted.slice(0,n).filter(p => !tied(p));
  const pool = sorted.filter(tied), needed = n-fixed.length;
  const as = pool.filter(p => p.skillLevel === 'A'), bs = pool.filter(p => p.skillLevel === 'B');
  const totalA = roster.filter(p=>p.skillLevel==='A').length-fixed.filter(p=>p.skillLevel==='A').length;
  let best = -1, chosen;
  for (let a = Math.max(0,needed-bs.length); a <= Math.min(needed,as.length); a++) {
    const score = quality(totalA-a, slots-(totalA-a), format);
    if (score > best) { best = score; chosen = [...as.slice(0,a), ...bs.slice(0,needed-a)]; }
  }
  const sitOut = [...fixed,...chosen], ids = new Set(sitOut.map(p=>p.id));
  return { active: roster.filter(p=>!ids.has(p.id)), sitOut };
}

// Circle factorization partitions every same-level edge exactly once. Cyclic
// bipartite factors partition every A/B edge once for equal groups. These fixed
// decompositions avoid the dead ends caused by choosing fresh pairs greedily.
function factors(players, cross) {
  const ordered = [...players].sort((a,b)=>a.id-b.id);
  if (cross) {
    const a=ordered.filter(p=>p.skillLevel==='A'), b=ordered.filter(p=>p.skillLevel==='B');
    if (a.length !== b.length) return [];
    return a.map((_,shift)=>a.map((p,i)=>[p,b[(i+shift)%b.length]]));
  }
  if (ordered.length % 2) return [];
  const result=[], ring=ordered.slice();
  for(let r=0;r<ring.length-1;r++) {
    result.push(Array.from({length:ring.length/2},(_,i)=>[ring[i],ring[ring.length-1-i]]));
    ring.splice(1,0,ring.pop());
  }
  return result;
}
function teamsFor(players, cross, history, rng) {
  if (!players.length) return [];
  const allowed=(a,b)=>!cross || a.skillLevel!==b.skillLevel;
  const cost=teams=>teams.reduce((sum,[a,b])=>sum+count(history,a,b),0);
  let best;
  for(const teams of shuffle(factors(players,cross),rng)) if(!best || cost(teams)<cost(best)) best=teams;
  if(best && cost(best)===0) return best;
  // Bounded fresh-edge matching. General imbalanced/subset cases need not retain
  // a full factorization. Never let arbitrary search block the UI indefinitely.
  let budget=4000;
  function fresh(rest) {
    if(!rest.length) return [];
    if(--budget<=0) return null;
    const [a,...others]=rest;
    for(const b of others) {
      if(!allowed(a,b)||count(history,a,b)) continue;
      const tail=fresh(others.filter(p=>p!==b));
      if(tail) return [[a,b],...tail];
    }
    return null;
  }
  const found=fresh(shuffle(players,rng));
  if(found) return found;
  const rest=shuffle(players,rng), greedy=[];
  while(rest.length) {
    const a=rest.shift();
    const candidates=rest.filter(b=>allowed(a,b)).sort((b,c)=>count(history,a,b)-count(history,a,c));
    const b=candidates[0];
    if(!b) throw new Error('Invalid skill composition');
    rest.splice(rest.indexOf(b),1); greedy.push([a,b]);
  }
  return !best||cost(greedy)<cost(best)?greedy:best;
}
function pairTeams(teams, opponents, matchups) {
  const memo=new Map();
  function solve(mask) {
    if(!mask) return { score:[0,0], courts:[] };
    if(memo.has(mask)) return memo.get(mask);
    let i=0; while(!(mask&(1<<i))) i++;
    let best;
    for(let j=i+1;j<teams.length;j++) if(mask&(1<<j)) {
      const a=teams[i],b=teams[j], tail=solve(mask^(1<<i)^(1<<j));
      const score=[tail.score[0]+a.reduce((s,p)=>s+b.reduce((v,q)=>v+count(opponents,p,q)**2,0),0),tail.score[1]+(matchups.get(keyMatchup(a,b))||0)**2];
      if(less(score,best?.score)) best={score,courts:[[...a,...b],...tail.courts]};
    }
    memo.set(mask,best); return best;
  }
  return solve((1<<teams.length)-1).courts;
}
function courtScore(courts, partners, opponents, matchups) {
  let repeat=0, partner=0, opponent=0, matchup=0;
  for(const [a,b,c,d] of courts) {
    for(const [x,y] of [[a,b],[c,d]]) { const n=count(partners,x,y);repeat+=n>0?1:0;partner+=n*n; }
    for(const x of [a,b])for(const y of [c,d])opponent+=count(opponents,x,y)**2;
    matchup+=(matchups.get(keyMatchup([a,b],[c,d]))||0)**2;
  }
  return [repeat,partner,opponent,matchup];
}
export function recordSkillRound(round, partners, matchups, opponents) {
  for(const court of round.courts) {
    const [a,b,c,d]=court.players;
    for(const [x,y] of [[a,b],[c,d]]) {const k=keyPair(x.id,y.id);partners.set(k,(partners.get(k)||0)+1);}
    for(const x of [a,b])for(const y of [c,d]) {const k=keyPair(x.id,y.id);opponents.set(k,(opponents.get(k)||0)+1);}
    const k=keyMatchup([a,b],[c,d]);matchups.set(k,(matchups.get(k)||0)+1);
  }
}
export function buildSkillRound(roster,index,selectedCourts,partners,matchups,opponents,format='standard',rng=Math.random) {
  // Exact legacy call, including RNG consumption and all existing fairness rules.
  if(format==='standard') return buildRound(roster,index,selectedCourts,partners,matchups,opponents);
  if(!PLAY_FORMATS[format] || roster.some(p=>!['A','B'].includes(p.skillLevel))) throw new Error('Assign A or B to every player first.');
  const slots=Math.min(selectedCourts,Math.floor(roster.length/4))*4;
  const {active,sitOut}=eligibleActive(roster,slots,index,format,rng);
  let best;
  for(let attempt=0;attempt<12;attempt++) {
    let a=shuffle(active.filter(p=>p.skillLevel==='A'),rng),b=shuffle(active.filter(p=>p.skillLevel==='B'),rng);
    const plan=composition(a.length,b.length,format),courts=[];
    const take=(list,n)=>list.splice(0,n);
    const make=(players,cross=false)=>courts.push(...pairTeams(teamsFor(players,cross,partners,rng),opponents,matchups));
    if(plan.balanced)make([...take(a,plan.balanced*2),...take(b,plan.balanced*2)],true);
    if(plan.a)make(take(a,plan.a*4));
    if(plan.b)make(take(b,plan.b*4));
    const overflow=[...a,...b];
    if(overflow.length) {
      const [x,y,z,w]=overflow;
      const choices=[[x,y,z,w],[x,z,y,w],[x,w,y,z]];
      const strength=p=>p.skillLevel==='A'?1:0;
      choices.sort((c,d)=>Math.abs(strength(c[0])+strength(c[1])-strength(c[2])-strength(c[3]))-Math.abs(strength(d[0])+strength(d[1])-strength(d[2])-strength(d[3])) || (less(courtScore([c],partners,opponents,matchups),courtScore([d],partners,opponents,matchups))?-1:1));
      courts.push(choices[0]);
    }
    const score=courtScore(courts,partners,opponents,matchups);
    if(less(score,best?.score))best={courts,score};
  }
  const round={index,closed:false,sitOut,courts:best.courts.map((players,i)=>({courtNumber:i+1,players,team1Ids:players.slice(0,2).map(p=>p.id),team2Ids:players.slice(2).map(p=>p.id)}))};
  recordSkillRound(round,partners,matchups,opponents);
  return round;
}

// Rebuild only open rounds; actual player positions (including swaps) are history.
export function regenerateSkillSchedule(schedule,roster,courts,format,rng=Math.random) {
  const partners=new Map(),matchups=new Map(),opponents=new Map();
  const people=roster.map(p=>({...p,sitOuts:0,lastSatRound:-Infinity}));
  for(const round of schedule.filter(r=>r.closed)) {
    recordSkillRound(round,partners,matchups,opponents);
    for(const p of round.sitOut) {const found=people.find(x=>x.id===p.id);if(found){found.sitOuts++;found.lastSatRound=Math.max(found.lastSatRound,round.index);}}
  }
  return schedule.map(round=>{
    if(round.closed)return round;
    const next=buildSkillRound(people,round.index,courts,partners,matchups,opponents,format,rng);
    for(const p of next.sitOut){p.sitOuts++;p.lastSatRound=round.index;}
    return next;
  });
}
