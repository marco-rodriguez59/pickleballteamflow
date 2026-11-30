export const skillNameKey = name => name.trim().normalize('NFKC').toLowerCase();
// Existing entries keep their identity and today's value. Only newly added names
// consult library defaults; ambiguous legacy names are never guessed.
export function reconcileToday(namesText, previous = [], savedPlayers = [], nextId = 1) {
  const remaining = [...previous];
  nextId = Math.max(nextId, ...previous.map(p=>p.id+1));
  const entries = namesText.split('\n').map(n=>n.trim()).filter(Boolean).map(name=>{
    const index=remaining.findIndex(p=>skillNameKey(p.name)===skillNameKey(name));
    if(index>=0)return {...remaining.splice(index,1)[0],name};
    const matches=savedPlayers.filter(p=>skillNameKey(p.displayName)===skillNameKey(name));
    return { id:nextId++, name, savedPlayerId:matches.length===1?matches[0].id:null, skillLevel:matches.length===1?matches[0].skillLevel:null };
  });
  return { entries,nextId };
}
export function applySavedDefaults(entries, savedPlayers, selectedIds) {
  return entries.map(entry=>{
    const matches=savedPlayers.filter(p=>selectedIds.includes(p.id)&&skillNameKey(p.displayName)===skillNameKey(entry.name));
    return matches.length===1?{...entry,savedPlayerId:matches[0].id,skillLevel:matches[0].skillLevel}:entry;
  });
}
