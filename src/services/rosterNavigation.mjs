import { shallowReactive } from 'vue';
import { createRosterPersistence } from './rosterPersistence.mjs';
import { reconcileToday, applySavedDefaults } from './skillRoster.mjs';
import { prepareRosterSelection } from './rosterSelection.mjs';

// One library writer across cached routes. Session state stays owned by Home.
export function createRosterNavigation(persistence = createRosterPersistence()) {
  return shallowReactive({
    persistence,
    home: null,
    get namesText() { return this.home ? this.home.namesText : persistence.snapshot().data.workingRoster.namesText; },
    get hasAssignments() { return !!this.home?.schedule.length; },
    apply(selection) {
      const snapshot = persistence.snapshot();
      const namesText = prepareRosterSelection({ ...selection, data: snapshot.data, namesText: this.namesText, hasAssignments: this.hasAssignments });
      if (this.home) this.home.applySavedRoster(selection);
      else {
        const working = snapshot.data.workingRoster;
        const today = reconcileToday(namesText, working.skillEntries || [], snapshot.data.players, working.nextSkillId || 1);
        persistence.saveWorkingRoster({ ...working, namesText, skillEntries: applySavedDefaults(today.entries,snapshot.data.players,selection.playerIds), nextSkillId: today.nextId });
      }
    }
  });
}
