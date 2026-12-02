// Help content only; no session or persistence dependencies.
export const helpTopics = [
  { id: 'skill-levels', title: 'Optional Skill Levels & Play Formats', steps: [
    'Standard Rotation is the default. Enter names and play without assigning skill levels; saved levels do not affect Standard assignments.',
    'For skill-aware play, choose Balanced Mix or Group by Level in Game Setup. Open Assign Levels and choose A (higher-level group), B (lower-level group), or Unassigned. Bulk actions fill only unassigned players. Apply Levels keeps today-only changes; Cancel discards the draft. All players need a level before generation.',
    'Balanced Mix creates A+B teams against A+B teams on as many courts as possible. Uneven counts may need same-level or mixed exception courts.',
    'Group by Level keeps skill groups on separate courts where possible, with mixed groups when needed. Sit-out fairness always comes first. Assignments and swaps show neutral court numbers and names, without individual skill labels.',
    'Existing saved players start Unassigned after updating; no level is guessed. Use the pencil in Saved Players to set Default skill level. You can also edit names and defaults while editing a saved roster; Save Roster commits them together and Cancel discards them.',
    'Default skill level in Players is optional and used when a player is loaded into a game. Levels for today on Play lets you adjust those starting values without changing saved players. You can also enter names and assign today’s levels without saving anyone. Existing session levels and format are locked until assignments are cleared with confirmation.',
    'Regenerate Open Rounds uses the session format, levels and actual completed-round partners and opponents, including swaps. Completed rounds remain unchanged. New guests need a level before skill-aware regeneration.'
  ], notes: ['Repeated partnerships eventually become unavoidable when eligible partners run out. Uneven attendance, limited courts, completed history and manual swaps may require earlier repeats. Manual swaps remain available even if they change a court’s skill composition.', 'A and B are relative to your group, not official ratings. No scores or accounts are needed.'], keywords: 'balanced mix group level skill A B unassigned defaults overrides' },
  { id: 'getting-started', title: 'Getting Started', steps: [
    'Start on Play: enter 8–24 names, one per line, or Scan Names from Photo. No saved-player setup is required. Load Players & Rosters is optional.',
    'Choose 2–12 available courts and the number of rounds. Each full court needs four players; extra players rotate through sit-outs.',
    'Tap Generate Court Assignments, then check the first round’s courts and Sit Out list. During a session, use Regenerate Open Rounds to preserve completed rounds. Start New Session requires confirmation before clearing assignments.'
  ], notes: ['Pickleball Team Flow varies partners and opponents, reduces repeat partnerships, and distributes sit-outs as evenly as possible.'] },
  { id: 'saved-rosters', title: 'Saved Players & Rosters', steps: [
    'To save regular players: open Players → Players → Add Players. Enter one or more names, one per line, then Save Players. Repeated or already-saved names are reported and skipped. Use the pencil to edit a name.',
    'To create a roster: open Players → Saved Rosters → Create Roster. Enter a roster name, choose Add Players, select saved players (or Select All), and tap Add to roster. Then Save Roster. Add new names to the Players list before creating the roster. Cancel discards unsaved roster edits.',
    'To play using a saved roster: open Play → Load Players & Rosters → Saved Rosters and tap Load beside the group you want. Confirm replacing the current names if asked. Clear existing assignments before loading players.',
    'To add individual saved players: open Play → Load Players & Rosters → Select Players. Choose names (or Select All), then tap Add to today’s roster.',
    'Adjust attendance in the Player Roster on Play: remove absent names and type guests on new lines. These edits change today’s roster only. Generate assignments when ready.',
    'To keep the names entered on Play, choose Save Players & Roster. Enter a new roster name and tap Save Roster. This creates a named roster and saves any new players to your library. To change an existing saved group, edit it under Players → Saved Rosters.',
    'To change a saved group: open Players → Saved Rosters and tap its pencil. Use a member’s trash icon to remove them from this roster only; they remain in Saved Players. Use Add Players to select additional saved players, then Save Roster and confirm the update. Cancel discards unsaved roster edits.',
    'To rename a saved player: open Players → Players, tap the pencil beside their name, edit the name, and tap Save Player. This updates the name throughout your saved rosters. The Player Roster on Play and generated rounds stay unchanged.',
    'Delete asks for confirmation. Deleting a saved player removes them from every saved roster, but leaves today’s roster and rounds unchanged. Deleting a roster keeps its saved players. Empty saved rosters are kept.'
  ], notes: ["Saved rosters are reusable groups. Changes to today's players won't change a saved roster unless you save those changes.", 'Saved Players is alphabetical; saved rosters keep their player order. Give people with the same name distinct display names, such as Marco R and Marco S.', 'Clearing today’s roster does not delete saved players or rosters. Your saved library and today’s draft stay on this device. Generated rounds are not restored after closing the app.'] },
  { id: 'rounds', title: 'Managing Rounds', steps: [
    'Each court shows two teams: Serving and Receiving. Check Sit Out for players waiting this round.',
    'Tap Complete Round when play finishes. The completed round collapses so you can see the next round.',
    'Tap a completed round’s header or chevron to expand it and review the matchups.',
    'If attendance changes, edit the Player Roster and tap Regenerate Open Rounds. Completed rounds stay unchanged.'
  ], notes: ['Players rotate between courts, partners, opponents, and sit-outs across rounds.'] },
  { id: 'swaps', title: 'Swapping Players', steps: [
    'In an open round, tap a court player’s name or swap icon.',
    'Choose the player to swap with. Players sitting out appear first, followed by players on courts. You can swap within a court or between courts.',
    'Only the two selected players exchange positions; other assignments remain unchanged.'
  ], notes: ['Swapping is available in open rounds, not completed rounds.'] },
  { id: 'scanning', title: 'Scanning Player Names', steps: [
    'Tap Scan Names from Photo below the Player Roster on Play and capture or select a clear photo of a printed or handwritten list.',
    'Wait for recognition to finish, then review the names in the Player Roster.',
    'Correct spelling, remove unwanted entries, and keep one player per line before generating assignments.'
  ], notes: ['Good lighting and clear handwriting help. You can always type names manually.'] },
  { id: 'settings', title: 'Settings & Preferences', steps: [
    'Court assignments show Serving and Receiving teams in the VS layout.',
    'Use Player Numbers to show or hide roster numbers beside player names. These display preferences are saved on this device.',
    'Use Rate App to leave a store review, or Share App to invite friends. You can edit the share message before sending it.'
  ], notes: [] },
  { id: 'support', title: 'Support & Privacy', steps: [], notes: [
    'No account is required. Player names and photos for scanning are processed within the app, not uploaded to a Pickleball Team Flow server. Photos are used for name recognition and are not stored by Pickleball Team Flow.',
    'Visit Support for assistance, troubleshooting, and contact information. Read the Privacy Policy for details. Both links are always available below.'
  ] },
  { id: 'about', title: 'About Pickleball Team Flow', steps: [], notes: ['Fair court assignments across multiple courts and rounds. Built to help facilitators organize doubles matchups, player rotations, and sit-outs.'], keywords: 'development team developer project manager Marco Rodriguez Andrea Nigels version' }
];

export function filterHelpTopics(query, topics = helpTopics) {
  const words = String(query ?? '').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return topics.filter(topic => {
    const text = [topic.title, ...topic.steps, ...topic.notes, topic.keywords ?? ''].join(' ').toLocaleLowerCase();
    return words.every(word => text.includes(word));
  });
}
