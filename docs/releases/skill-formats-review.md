# Optional skill formats — draft review checkpoint

Base: `f2cb2f30d918d8b92bbfbf6d62ad78f9db7a61e6` (upstream master, merged PR #38).
Branch: `feature/player-skill-level-formats`. Version remains 1.5.0.

## Implementation

- `Home.vue`: optional Play Format, today-only level controls, missing-level guidance,
  court-composition summary, assignment badges and labels, session locks and skill-aware
  regeneration. Standard's legacy roster parser and `utils.js` builder are unchanged.
- `SkillLevelSelect.vue`: shared labeled Ionic A/B/Unassigned selector, neutral badges,
  44px minimum controls and wrapping rows. Large-text rows stack instead of squeezing names.
- `SavedRostersModal.vue`: optional default on single-player creation and player editing;
  staged name/level edits in roster editor. Cancel discards drafts. Library mutations use
  the existing atomic persistence boundary, retaining drafts on storage failures.
- `rosterData.mjs`, `rosterPersistence.mjs`: schema 1 → 2 migration adds null skillLevel
  to saved players, preserving IDs, rosters and working data. No hydration write; a later
  successful write persists the migration. Corrupt/future data remains protected.
- `skillRoster.mjs`, `rosterNavigation.mjs`: working entries retain today-only values by
  normalized name on reorder and use stable numeric session IDs separate from library IDs.
  Newly typed/scanned names inherit only an unambiguous saved match. Explicit library loads
  apply defaults; subsequent saved edits do not change today's entries. New/renamed manual
  names are treated as new entries rather than guessing who was renamed.
- `rosterEditor.mjs`: stages default updates in the same document as membership and names.
- `skillScheduling.mjs`: isolated format dispatch, fair active-player selection, constrained
  court composition, partnership matching and completed-history regeneration.
- `helpTopics.mjs`: searchable explanation of formats, defaults, overrides and limits.
- Tests: existing fixtures updated for schema 2/new component state without removing
  behavioral assertions; new deterministic scheduling/migration tests added.
- iOS workflow: source/JavaScript-test changes now trigger its existing unsigned validation.
  Signing, counters, upload conditions, identifiers and native lifecycle are unchanged.

## Scheduling and guarantees

Standard dispatches directly to the original buildRound, preserving RNG consumption.
Skill formats choose sit-outs by least total sits and then avoiding consecutive sits;
composition may break ties only within the boundary eligibility group. No level gets
priority over fair rest. All active players appear exactly once; no extra sit-outs are
introduced to separate levels.

Balanced Mix reserves the maximum possible 2A/2B courts before optimizing partnerships.
Teams on these courts are strictly A+B. Remaining homogeneous courts and at most one
exception court fill capacity. Exception teams minimize A-count imbalance first.
Group by Level reserves floor(A/4) A courts followed by floor(B/4) B courts and any mixed
remainder. Team imbalance is minimized on overflow.

Cyclic bipartite factors cover every A/B partnership for equal full groups. Circle
factorization covers every same-level partnership for complete even groups. Deterministic
multi-seed tests prove 4A+4B/4 rounds, 8A+8B/8 rounds, eight same-level players/7 rounds,
and four same-level players/3 rounds without repeats. Partner preference precedes
opponents and complete-matchup optimization. Actual completed positions, including
swaps, rebuild history; completed objects are returned unchanged.

**Draft limitation to review:** for arbitrary changing attendance, imbalanced subsets and
completed history, fresh matching is bounded to 4,000 search nodes per group and 12
composition candidates per round. It seeks unused pairs before repeats, but is not a
proof that every globally feasible repeat-free schedule will be found. The complete
cases above are guaranteed; the broad 'whenever mathematically possible' acceptance
criterion is not yet fully established for arbitrary cases. Do not finalize this PR as
meeting that stronger guarantee without further work/review. Repeats can be mathematically
necessary after eligible partners are exhausted or when capacity, history and attendance
remove feasible pairings. A bounded-search miss is distinct from mathematical necessity.

## Validation at this checkpoint

- 140 JavaScript tests pass (121 existing + 19 new), including 8–24 players × 1–4 courts,
  three level distributions, both formats, 12 rounds; total sits differ by at most one.
- Six Python compiled-bundle validator tests pass.
- Production web build and Capacitor iOS sync pass.
- Android web build/sync passes; native Gradle build not run: local Java/Android SDK absent.
- Browser preview: 320×720, 390×844, 768×1024, 1000×800; 32px root text + bold.
  Real rendered preview captures are available locally at `/review-skill/index.html`.
  Tests use isolated browser contexts, not the user's saved library.
- Native iOS CI result pending. No TestFlight build/upload authorized or dispatched.
- Browser wide viewport is **not physical or simulated Duo Device Hub validation**.
  iOS/Android hardware, VoiceOver/TalkBack, software keyboard and folding checks remain.
- No dependency changes. Existing npm audit: 11 findings (5 moderate, 5 high, 1 critical).
  Existing Vite chunk-size warning and Capacitor Android/core version mismatch remain.
  Android sync's unrelated generated Share registrations were not included in this feature.

## Review and release gates

Review terminology, select controls, court labels and overflow presentation in the gallery
before finalizing. Then resolve the bounded-matching limitation, complete native/device
validation (including ordinary iPhone and Duo transitions with keyboard/modals), review
existing audit findings separately, and seek explicit permission for TestFlight. No merge,
App Review submission, store metadata edit or release is part of this checkpoint.
