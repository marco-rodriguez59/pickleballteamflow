<template>
  <div class="home-page">
    <ion-modal :is-open="levelEditorOpen" class="app-modal saved-library-modal" @didDismiss="levelEditorOpen = false">
      <header class="level-editor-header"><h2>Assign Levels</h2><ion-button fill="outline" @click="levelEditorOpen = false">Cancel</ion-button></header>
      <ion-content><div class="level-editor-body skill-setup">
        <p>A = higher skill group · B = lower skill group. Changes apply only to today. Saved defaults stay unchanged.</p>
        <p role="status">{{ draftCounts.A }} A · {{ draftCounts.B }} B · {{ draftCounts.unassigned }} unassigned</p>
        <div class="level-bulk-actions"><ion-button fill="outline" @click="assignUnassigned('A')">Unassigned → A</ion-button><ion-button fill="outline" @click="assignUnassigned('B')">Unassigned → B</ion-button></div>
        <div v-for="player in levelDraft" :key="player.id" class="today-level-row">
          <span class="today-level-name">{{ player.name }}</span>
          <SetupChoiceGroup :label="`${player.name}: level for today`" :options="editorChoices" v-model="player.skillLevel" :disabled="levelLocked(player.id)" />
        </div>
        <ion-button fill="outline" color="danger" @click="resetDraftLevels">Reset today's editable levels</ion-button>
        <p v-if="levelEditorError" role="alert">{{ levelEditorError }}</p>
      </div></ion-content>
      <footer class="level-editor-header"><ion-button @click="applyLevelDraft">Apply Levels</ion-button><ion-button fill="outline" @click="levelEditorOpen = false">Cancel</ion-button></footer>
    </ion-modal>
    <!-- =========================================================
         PAGE BRAND HEADER
    ========================================================== -->
    <div class="page-heading home-brand-heading mb-4">
      <img
        src="../assets/pickleball-team-flow-mark.png"
        alt=""
        class="home-brand-logo"
        aria-hidden="true"
      >

      <div class="home-heading-copy">
        <div class="app-eyebrow">
          PLAY
        </div>

        <h1 class="page-title mb-2">
          Pickleball Team Flow
        </h1>

        <p class="page-subtitle text-secondary mb-0">
          Load your roster, configure courts, then generate assignments.
        </p>
      </div>
    </div>

    <!-- =========================================================
         TODAY'S PLAYERS
    ========================================================== -->
    <div class="setup-columns">
    <section class="setup-section mb-4" aria-labelledby="players-card-title">
      <ion-card class="setup-card">
        <ion-card-content class="setup-card-content">
          <div class="setup-heading">
            <div
              class="setup-icon"
              aria-hidden="true"
            >
              <ion-icon :icon="peopleOutline" />
            </div>

            <div class="setup-heading-text">

              <h2 id="players-card-title" class="h5 mb-0">
                Who's Playing
              </h2>
            </div>
          </div>

          <div class="roster-section">
            <div class="roster-heading">
              <div class="roster-heading-copy">
                <div class="setting-label roster-label">
                  Player Roster
                </div>

                <div id="roster-instructions" class="roster-instruction">
                  Enter one player per line, or load a saved roster.
                </div>
              </div>

              <div class="roster-heading-actions">

                <ion-button
                  v-if="players.length"
                  fill="clear"
                  color="danger"
                  class="clear-roster-button"
                  aria-label="Clear today’s roster"
                  @click="clearRoster()"
                >
                  <ion-icon
                    :icon="trashOutline"
                    slot="start"
                  />

                  Clear today’s roster
                </ion-button>
              </div>
            </div>

            <div class="saved-roster-actions" role="group" aria-label="Roster actions">
            <ion-button fill="outline" class="saved-library-button" @click="openPlayerSelector">
              <span class="saved-library-action-content">
                <span class="saved-library-action-icon" aria-hidden="true"><ion-icon :icon="folderOpenOutline" /></span>
                <span>Load Players &amp; Rosters</span>
              </span>
            </ion-button>
            <ion-button v-if="players.length" fill="outline" class="saved-library-button" :disabled="!players.length" @click="openSaveRoster">
              <span class="saved-library-action-content">
                <span class="saved-library-action-icon" aria-hidden="true"><ion-icon :icon="saveOutline" /></span>
                <span>Save Players &amp; Roster</span>
              </span>
            </ion-button>
            </div>
            <div class="roster-input-wrapper">
              <ion-textarea
                ref="rosterTextarea"
                v-model="namesText"
                class="roster-textarea"
                fill="outline"
                :rows="6"
                :auto-grow="true"
                placeholder="Tap here to enter player names...&#10;John&#10;Sara"
                aria-label="Player roster"
                helper-text="8–24 players are supported."
                @ionInput="handleRosterInput"
              />

              <div
                class="player-count player-count-floating"
                :class="{
                  'player-count-ready':
                    players.length >= 8 &&
                    players.length <= 24
                }"
                aria-live="polite"
              >
                {{ players.length }}
                player{{ players.length === 1 ? '' : 's' }}
              </div>
            </div>



            <input
              type="file"
              ref="imageInput"
              @change="handleImageUpload"
              accept="image/*"
              capture="environment"
              style="display: none;"
            />

            <ion-button
              expand="block"
              fill="outline"
              class="scan-button"
              @click="$refs.imageInput.click()"
              :disabled="isProcessing"
            >
              <ion-icon
                :icon="cameraOutline"
                slot="start"
              />

              {{
                isProcessing
                  ? 'Processing Photo...'
                  : 'Scan Names from Photo'
              }}
            </ion-button>

            <div
              v-if="ocrProgress"
              class="small text-secondary mt-2"
              role="status"
              aria-live="polite"
            >
              {{ ocrProgress }}
            </div>
          </div>
        </ion-card-content>
      </ion-card>
    </section>

    <!-- =========================================================
         GAME SETUP
    ========================================================== -->
    <section class="setup-section mb-4" aria-labelledby="config-card-title">
      <ion-card class="setup-card">
        <ion-card-content class="setup-card-content">
          <div class="setup-heading">
            <div
              class="setup-icon"
              aria-hidden="true"
            >
              <ion-icon :icon="playOutline" />
            </div>

            <div class="setup-heading-text">

              <h2 id="config-card-title" class="h5 mb-0">
                Game Setup
              </h2>
            </div>
          </div>

          <div class="settings-grid">
            <div class="setting-card">
              <ion-select
                v-model="courtCount"
                class="setting-select"
                label="Courts"
                label-placement="stacked"
                fill="outline"
                interface="popover"
                aria-label="Number of Courts"
              >
                <ion-select-option
                  v-for="n in 11"
                  :key="n + 1"
                  :value="n + 1"
                >
                  {{ n + 1 }}
                </ion-select-option>
              </ion-select>

              <div class="small text-secondary setting-helper">
                {{ courtCount * 4 }} playing spots
              </div>
            </div>

            <div class="setting-card">
              <ion-select
                v-model="roundCount"
                class="setting-select"
                label="Rounds"
                label-placement="stacked"
                fill="outline"
                interface="popover"
                aria-label="Number of Rounds"
              >
                <ion-select-option
                  v-for="n in 12"
                  :key="n"
                  :value="n"
                >
                  {{ n }}
                </ion-select-option>
              </ion-select>

              <div class="small text-secondary setting-helper">
                Planned games
              </div>
            </div>
          </div>

          <section class="skill-setup" aria-label="Play format">
            <h3 class="h5">Play Format</h3>
            <SetupChoiceGroup v-model="playFormat" :options="compactFormats" label="Play Format" cards class="refined-format-cards" :disabled="schedule.length > 0" />
            <details class="format-help">
              <summary>About play formats</summary>
              <p v-for="format in formatChoices" :key="format.value"><strong>{{ format.label }}:</strong> {{ format.value === 'standard' ? 'Rotate freely without levels.' : format.value === 'balanced' ? 'A+B versus A+B when possible.' : 'Keep the two skill groups on separate courts when possible.' }}</p>
              <p>Uneven groups may need mixed courts. Fair sit-outs come first.</p>
              <p v-if="skillSummary">{{ skillSummary }}</p>
            </details>
            <p v-if="schedule.length">The format and existing levels stay locked during this session.</p>
            <template v-if="playFormat !== 'standard'">
              <div class="skill-heading"><h3 class="h5">Levels for today</h3><span>Today only</span></div>
              <p role="status">{{ levelCounts.A }} A · {{ levelCounts.B }} B · {{ levelCounts.unassigned }} unassigned</p>
              <ion-button fill="outline" class="saved-library-button assign-levels-action" @click="openLevelEditor">
                <span class="saved-library-action-content"><span class="saved-library-action-icon" aria-hidden="true"><ion-icon :icon="peopleOutline" /></span><span>Assign Levels</span></span>
              </ion-button>
            </template>
          </section>

          <div
            class="game-summary"
            aria-label="Game setup summary"
          >
            <div>
              <strong>{{ players.length }}</strong>
              <span>Players</span>
            </div>

            <div>
              <strong>{{ courtCount }}</strong>
              <span>Courts</span>
            </div>

            <div>
              <strong>{{ roundCount }}</strong>
              <span>Rounds</span>
            </div>

            <div>
              <strong>
                {{
                  Math.max(
                    players.length -
                      (Math.min(courtCount, fullCourtCount) * 4),
                    0
                  )
                }}
              </strong>
              <span>Sitting Out</span>
            </div>
          </div>

          <div
            id="setup-guidance"
            class="setup-guidance small text-secondary"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <p v-if="duplicateGuidance">{{ duplicateGuidance }}</p>
            <p v-if="skillGuidance">{{ skillGuidance }}</p>
            <p v-if="rosterGuidance">{{ rosterGuidance }}</p>
            <p v-if="courtCapacityGuidance">{{ courtCapacityGuidance }}</p>
          </div>

          <ion-button
            expand="block"
            class="generate-button"
            v-if="!schedule.length"
            :disabled="!canGenerate"
            aria-describedby="roster-instructions setup-guidance"
            @click="generate()"
          >
            <ion-icon
              :icon="playOutline"
              slot="start"
            />

            Generate Court Assignments
          </ion-button>

          <div
            v-if="schedule.length"
            class="secondary-actions"
          >
            <ion-button
              v-if="hasOpenRounds"
              expand="block"
              fill="outline"
              class="secondary-action"
              @click="regenerateRemaining()"
            >
              <ion-icon
                :icon="refreshOutline"
                slot="start"
              />

              Regenerate Open Rounds
            </ion-button>

            <ion-button
              expand="block"
              fill="outline"
              color="danger"
              class="secondary-action"
              @click="confirmClearAssignments()"
            >
              <ion-icon
                :icon="trashOutline"
                slot="start"
              />

              Start New Session
            </ion-button>
          </div>
        </ion-card-content>
      </ion-card>
    </section>

    </div>

    <!-- =========================================================
         COURT ASSIGNMENTS
    ========================================================== -->
    <section class="assignments-section">
      <div class="assignments-heading">
        <div>
          <div class="section-eyebrow">
            YOUR GAME
          </div>

          <div class="assignment-title-row">
            <h2 class="assignments-title">
              Court Assignments
            </h2>

            <span
              v-if="schedule.length"
              class="round-count-text"
            >
              {{ schedule.length }}
              round{{ schedule.length === 1 ? '' : 's' }}
            </span>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <ion-card
        v-if="!schedule.length"
        class="empty-assignments"
      >
        <ion-card-content class="empty-content">
          <div
            class="empty-icon"
            aria-hidden="true"
          >
            <ion-icon :icon="peopleOutline" />
          </div>

          <h3>
            Ready when you are
          </h3>

          <p>
            Enter at least <strong>8 players</strong>,
            choose your courts and rounds, then select
            <strong>Generate Court Assignments</strong>.
          </p>
        </ion-card-content>
      </ion-card>

      <aside
        v-if="schedule.some(round => !round.closed) && !swapHintDismissed"
        class="swap-coaching-hint"
        aria-label="Player swap tip"
      >
        <ion-icon :icon="swapHorizontalOutline" aria-hidden="true" />
        <p><strong>Want to adjust a matchup?</strong><br>Tap any player to swap positions.</p>
        <button type="button" class="swap-hint-dismiss" @click="dismissSwapHint">
          Got it
        </button>
      </aside>

      <!-- Rounds -->
      <div
        v-if="schedule.length"
        class="rounds-list"
      >
        <ion-card
          v-for="round in sortedSchedule"
          :key="round.index"
          class="round-card"
          :class="{
            'round-card-completed': round.closed
          }"
        >
          <div
            :id="'round-header-' + round.index"
            class="round-card-header"
            :role="round.closed ? 'button' : undefined"
            :tabindex="round.closed ? 0 : -1"
            :aria-expanded="round.closed ? isRoundExpanded(round) : undefined"
            :aria-controls="round.closed ? 'round-content-' + round.index : undefined"
            :aria-label="round.closed ? 'Round ' + round.index + ', completed' : undefined"
            @click="round.closed && toggleRoundExpanded(round)"
            @keydown.enter.prevent="round.closed && toggleRoundExpanded(round)"
            @keydown.space.prevent="round.closed && toggleRoundExpanded(round)"
          >
            <div class="round-heading">
              <div class="round-label">
                ROUND
              </div>

              <h3 class="round-title">
                Round {{ round.index }}
              </h3>
            </div>

            <div class="round-actions">
              <span
                class="round-status"
                :class="
                  round.closed
                    ? 'round-status-closed'
                    : 'round-status-open'
                "
              >
                {{
                  round.closed
                    ? 'Completed'
                    : 'Open'
                }}
              </span>

              <ion-icon
                v-if="round.closed"
                :icon="isRoundExpanded(round) ? chevronUpOutline : chevronDownOutline"
                class="round-chevron"
                aria-hidden="true"
              />
            </div>
          </div>

          <div
            v-show="isRoundExpanded(round)"
            :id="'round-content-' + round.index"
            class="round-content"
          >
            <!-- Sit Out -->
            <div
              v-if="round.sitOut.length"
              class="sit-out-card"
            >
              <div class="sit-out-heading">
                <div>
                  <div class="sit-out-label">
                    THIS ROUND
                  </div>

                  <h4 class="sit-out-title">
                    Sit Out
                  </h4>
                </div>

                <span
                  class="sit-out-count"
                  :aria-label="
                    round.sitOut.length +
                    ' players sitting out'
                  "
                >
                  {{ round.sitOut.length }}
                </span>
              </div>

              <div class="sit-out-players">
                <span
                  v-for="player in round.sitOut"
                  :key="player.id"
                  class="sit-out-player"
                >
                  <span
                    v-if="showNumbers"
                    class="sit-out-player-number"
                    :aria-label="
                      'Player number ' +
                      player.id
                    "
                  >
                    #{{ player.rosterNumber ?? player.id }}
                  </span>

                  <span class="sit-out-player-name">
                    {{ player.name }}
                  </span>
                </span>
              </div>

              <div
                v-if="!round.closed"
                class="sit-out-help"
              >
                <ion-icon
                  :icon="informationCircleOutline"
                  aria-hidden="true"
                />

                <span>
                  Need to make a change? Tap any court
                  player to swap positions with another player
                  in this round.
                </span>
              </div>
            </div>

            <!-- Courts -->
            <div class="courts-grid">
              <div
                v-for="court in round.courts"
                :key="court.courtNumber"
                class="court-card"
              >
                <div class="court-card-header">
                  <div
                    class="court-heading-icon"
                    aria-hidden="true"
                  >
                    <ion-icon :src="courtLayoutIcon" />
                  </div>

                  <h4 class="court-title">
                    Court {{ court.courtNumber }}
                  </h4>
                </div>

                <!-- VS VIEW -->
                <div
                  class="vs-matchup"
                >
                  <div class="vs-team">
                    <div class="vs-team-label">
                      Serving
                    </div>

                    <button
                      v-for="
                        player in
                        court.players.slice(0, 2)
                      "
                      :key="player.id"
                      type="button"
                      class="vs-player"
                      :disabled="
                        round.closed
                      "
                      :aria-label="
                        !round.closed
                          ? 'Swap ' + player.name
                          : player.name
                      "
                      @click="
                        !round.closed &&
                        openSubModal(
                          round,
                          court,
                          player
                        )
                      "
                    >
                      <span
                        v-if="showNumbers"
                        class="player-number"
                      >
                        #{{ player.rosterNumber ?? player.id }}
                      </span>

                      <span class="vs-player-name">
                        {{ player.name }}
                      </span>
                      <ion-icon
                        v-if="!round.closed"
                        :icon="swapHorizontalOutline"
                        class="swap-indicator"
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div
                    class="vs-divider"
                    aria-hidden="true"
                  >
                    VS
                  </div>

                  <div class="vs-team">
                    <div class="vs-team-label">
                      Receiving
                    </div>

                    <button
                      v-for="
                        player in
                        court.players.slice(2, 4)
                      "
                      :key="player.id"
                      type="button"
                      class="vs-player"
                      :disabled="
                        round.closed
                      "
                      :aria-label="
                        !round.closed
                          ? 'Swap ' + player.name
                          : player.name
                      "
                      @click="
                        !round.closed &&
                        openSubModal(
                          round,
                          court,
                          player
                        )
                      "
                    >
                      <span
                        v-if="showNumbers"
                        class="player-number"
                      >
                        #{{ player.rosterNumber ?? player.id }}
                      </span>

                      <span class="vs-player-name">
                        {{ player.name }}
                      </span>
                      <ion-icon
                        v-if="!round.closed"
                        :icon="swapHorizontalOutline"
                        class="swap-indicator"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Idle Court Notice -->
            <div
              v-if="
                round.courts.length <
                courtCount
              "
              class="idle-courts"
            >
              <ion-icon
                :icon="informationCircleOutline"
                aria-hidden="true"
              />

              <span>
                {{
                  courtCount -
                  round.courts.length
                }}
                court{{
                  courtCount -
                    round.courts.length ===
                  1
                    ? ''
                    : 's'
                }}
                idle this round.
              </span>
            </div>

            <ion-button
              v-if="!round.closed"
              expand="block"
              fill="solid"
              class="complete-round-button"
              :aria-label="'Complete round ' + round.index"
              @click="completeRoundAndFocus(round)"
            >
              <ion-icon :icon="checkmarkCircleOutline" slot="start" aria-hidden="true" />
              Complete Round
            </ion-button>

            <!-- Completed Round Actions -->
            <div
              v-if="round.closed"
              class="closed-round-summary"
            >
              <ion-icon
                :icon="checkmarkCircleOutline"
                aria-hidden="true"
              />

              <span>
                Round {{ round.index }} is complete.
              </span>

              <ion-button
                fill="clear"
                size="small"
                color="medium"
                :aria-label="
                  'Mark round ' +
                  round.index +
                  ' as open'
                "
                @click="markRoundOpen(round)"
              >
                <ion-icon
                  :icon="refreshOutline"
                  slot="start"
                />

                Mark as Open
              </ion-button>
            </div>
          </div>
        </ion-card>
      </div>
    </section>

    <PlayerRosterSelector
      v-if="selectorOpen"
      :is-open="selectorOpen"
      :persistence="rosterPersistence"
      :names-text="namesText"
      :has-assignments="schedule.length > 0"
      @close="selectorOpen = false"
      @apply="applySavedRoster"
    />

    <!-- =========================================================
         SWAP PLAYERS MODAL
    ========================================================== -->
    <ion-modal
      :is-open="subModal.show"
      class="app-modal substitution-modal"
      aria-labelledby="swap-player-title"
      :backdrop-dismiss="true"
      @didDismiss="closeSubModal"
    >
          <div class="sub-modal-header">
            <div class="sub-modal-heading-copy">
              <div class="sub-modal-eyebrow">
                SWAP PLAYERS
              </div>

              <h2 id="swap-player-title" class="sub-modal-title">
                Swap Player
              </h2>
            </div>

            <ion-button
              fill="clear"
              color="medium"
              class="sub-modal-close"
              aria-label="Close swap players window"
              @click="closeSubModal"
            >
              <ion-icon
                :icon="closeOutline"
                slot="icon-only"
              />
            </ion-button>
          </div>

      <ion-content class="substitution-content">
        <div class="sub-modal-shell">
          <div class="sub-current-player">
            <div class="small text-secondary mb-1">
              Selected player
            </div>

            <div class="sub-current-player-name">
              {{ subModal.player?.name }}
            </div>

            <div class="small text-secondary mt-1">
              Court {{ subModal.court?.courtNumber }} · {{ selectedSwapSide }} ·
              Round {{ subModal.round?.index }}
            </div>
          </div>

          <div class="sub-instruction">
            Choose another player in this round to swap positions with
            {{ subModal.player?.name }}.
          </div>

          <section
            v-for="group in swapPlayerGroups"
            :key="group.key"
            class="swap-player-group"
            :aria-labelledby="'swap-group-' + group.key"
          >
            <h3 :id="'swap-group-' + group.key" class="swap-group-title">
              {{ group.label }}
            </h3>
            <div class="sub-player-list">
              <button
                v-for="option in group.players"
                :key="option.player.id"
                type="button"
                class="sub-player-option"
                :aria-label="'Swap ' + subModal.player?.name + ' with ' +
                  option.player.name + ', ' + group.label +
                  (option.side ? ', ' + option.side : '')"
                @click="confirmSubstitution(option.player)"
              >
                <span class="sub-player-option-name">
                  <span v-if="showNumbers" class="player-number">
                    #{{ option.player.rosterNumber ?? option.player.id }}
                  </span>
                  <span class="sub-player-option-name-text">
                    {{ option.player.name }}
                    <span v-if="option.side" class="swap-player-side">
                      {{ option.side }}
                    </span>
                  </span>
                </span>
                <span class="sub-player-action" aria-hidden="true">
                  Swap
                  <ion-icon :icon="arrowForwardOutline" />
                </span>
              </button>
            </div>
          </section>

          <div class="sub-modal-note">
            <ion-icon :icon="informationCircleOutline" aria-hidden="true" />
            <span>Only these two positions in this round will change.</span>
          </div>

          <ion-button
            expand="block"
            fill="outline"
            color="medium"
            class="sub-cancel-button"
            @click="closeSubModal"
          >
            Cancel
          </ion-button>
        </div>
      </ion-content>
    </ion-modal>

    <!-- =========================================================
         SETTINGS MODAL (MOBILE ONLY)
    ========================================================== -->
    <ion-modal
      v-if="isMobile"
      :is-open="settingsModal.show"
      class="app-modal settings-modal"
      :backdrop-dismiss="true"
      @didDismiss="closeSettingsModal"
    >
      <div class="settings-content">
        <div class="settings-modal-shell">
          <div class="settings-modal-header">
            <div class="settings-modal-heading-copy">
              <div class="settings-modal-eyebrow">
                APP CONTROLS
              </div>

              <h2 class="settings-modal-title">
                Settings
              </h2>

              <p class="settings-modal-subtitle">
                Customize how court assignments are displayed.
              </p>
            </div>

            <ion-button
              fill="clear"
              color="medium"
              class="settings-modal-close"
              aria-label="Close settings"
              @click="closeSettingsModal"
            >
              <ion-icon
                :icon="closeOutline"
                slot="icon-only"
              />
            </ion-button>
          </div>



          <ion-card class="settings-card">
            <ion-card-content class="settings-card-content">
              <div class="number-control">
                <div class="setting-copy">
                  <div class="setting-label">
                    Player Numbers
                  </div>

                  <div class="setting-help">
                    Show roster numbers next to player names.
                  </div>
                </div>

                <ion-toggle
                  v-model="showNumbers"
                  aria-label="Show player numbers"
                />
              </div>
            </ion-card-content>
          </ion-card>

          <ion-button
            expand="block"
            class="settings-done-button"
            @click="closeSettingsModal"
          >
            Done
          </ion-button>
        </div>
      </div>
    </ion-modal>

    <!-- =========================================================
         RATE APP PROMPT
    ========================================================== -->
    <ion-modal
      :is-open="rateModal.show"
      class="app-modal rate-modal"
      :backdrop-dismiss="true"
      @didDismiss="closeRateModal"
    >
      <div class="rate-modal-shell">
        <div class="rate-modal-icon" aria-hidden="true">
          ⭐
        </div>

        <h2 class="rate-modal-title">
          Enjoying Pickleball Team Flow?
        </h2>

        <p class="rate-modal-body">
          If the app is helping your sessions run smoothly, we'd love a
          quick review on the store — it really helps!
        </p>

        <ion-button
          expand="block"
          class="rate-modal-btn-primary"
          @click="handleRateNow"
        >
          Rate the App
        </ion-button>

        <ion-button
          expand="block"
          fill="clear"
          class="rate-modal-btn-later"
          @click="handleRateLater"
        >
          Maybe Later
        </ion-button>

        <ion-button
          expand="block"
          fill="clear"
          class="rate-modal-btn-decline"
          @click="handleRateDecline"
        >
          No Thanks
        </ion-button>
      </div>
    </ion-modal>

    <!-- =========================================================
         TOAST
    ========================================================== -->
    <ion-toast
      :is-open="toast.show"
      :message="toast.message"
      :color="toast.color"
      :duration="toast.duration"
      position="bottom"
      @didDismiss="toast.show = false"
    />
  </div>
</template>

<script>
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonIcon,
  IonLabel,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonToast,
  IonToggle,
  alertController,
  isPlatform
} from '@ionic/vue';

import {
  arrowForwardOutline,
  cameraOutline,
  checkmarkCircleOutline,
  closeOutline,
  chevronDownOutline,
  chevronUpOutline,
  gridOutline,
  homeOutline,
  informationCircleOutline,
  peopleOutline,
  folderOpenOutline,
  saveOutline,
  playOutline,
  refreshOutline,
  settingsOutline,
  swapHorizontalOutline,
  trashOutline
} from 'ionicons/icons';

import {
  buildRound,
  keyPair,
  keyMatchup
} from '../utils.js';

import {
  setShowNumbers,
  settings
} from '../settingsStore.js';

import { createWorker } from 'tesseract.js';
import courtLayoutIcon from '../assets/court-layout.svg';
import { openRateApp, recordGameCompleted, markRated, markDeclined, requestCompletionReview } from '../services/rateApp.js';
import { inject } from 'vue';
import PlayerRosterSelector from './PlayerRosterSelector.vue';
import SetupChoiceGroup from './SetupChoiceGroup.vue';
import { PLAY_FORMATS, buildSkillRound, regenerateSkillSchedule, composition } from '../services/skillScheduling.mjs';
import { reconcileToday, applySavedDefaults } from '../services/skillRoster.mjs';
import { prepareRosterSelection } from '../services/rosterSelection.mjs';
import { reviewRosterImport, saveRosterFromText } from '../services/rosterImport.mjs';

export default {
  name: 'Home',

  components: {
    PlayerRosterSelector,
    SetupChoiceGroup,
    IonButton,
    IonCard,
    IonCardContent,
    IonContent,
    IonIcon,
    IonLabel,
    IonModal,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonToast,
    IonToggle
  },

  setup() {
    const rosterNavigation = inject('rosterNavigation');
    return {
      rosterNavigation,
      rosterPersistence: rosterNavigation.persistence,
      courtLayoutIcon,
      arrowForwardOutline,
      cameraOutline,
      checkmarkCircleOutline,
      closeOutline,
      chevronDownOutline,
      chevronUpOutline,
      gridOutline,
      homeOutline,
      informationCircleOutline,
      peopleOutline,
      folderOpenOutline,
      saveOutline,
      playOutline,
      refreshOutline,
      settingsOutline,
      swapHorizontalOutline,
      trashOutline
    };
  },

  data() {
    const { data, status } = this.rosterPersistence.snapshot();
    return {
      isMobile:
        isPlatform('ios') ||
        isPlatform('android') ||
        isPlatform('mobile'),

      levelEditorOpen: false, levelDraft: [], levelEditorError: '',
      editorChoices: [{value:'A',label:'A'},{value:'B',label:'B'},{value:null,label:'Unassigned'}],
      playFormats: PLAY_FORMATS,
      formatChoices: [
        { value: 'standard', label: 'Standard Rotation', description: 'No skill levels needed' },
        { value: 'balanced', label: 'Balanced Mix', description: 'A+B teams whenever possible' },
        { value: 'grouped', label: 'Group by Level', description: 'Separate A and B courts when possible' }
      ],
      levelChoices: [
        { value: 'A', label: 'A', accessibleLabel: 'A — higher level' },
        { value: 'B', label: 'B', accessibleLabel: 'B — lower level' }
      ],
      playFormat: data.workingRoster.playFormat || 'standard',
      todaySkills: reconcileToday(data.workingRoster.namesText, data.workingRoster.skillEntries || [], data.players, data.workingRoster.nextSkillId || 1),
      sessionFormat: 'standard',
      sessionSkills: [],
      namesText: data.workingRoster.namesText,
      courtCount: data.workingRoster.courtCount,
      roundCount: data.workingRoster.roundCount,
      rosterStorageStatus: status,
      rosterStorageWarningShown: false,
      selectorOpen: false,
      schedule: [],

      // UI-only state.
      // Does not change whether a round is completed.
      expandedRounds: {},
      swapHintDismissed: (() => {
        try { return localStorage.getItem('ptf.swapHint.dismissed.v1') === 'true'; }
        catch { return false; }
      })(),

      isProcessing: false,
      ocrProgress: '',

      subModal: {
        show: false,
        round: null,
        court: null,
        player: null
      },

      settingsModal: {
        show: false
      },

      rateModal: {
        show: false
      },

      toast: {
        show: false,
        message: '',
        color: 'danger',
        duration: 4000
      }
    };
  },

  mounted() {
    this.rosterNavigation.home = this;
    this.warnIfRosterNotSaved();
  },

  // Hydration happens in data(), before these watchers are installed. Synchronous
  // writes avoid losing the last edit if the app is immediately closed/backgrounded.
  watch: {
    namesText: { handler() { this.syncTodaySkills(); this.persistWorkingRoster(); }, flush: 'sync' },
    playFormat: { handler: 'persistWorkingRoster', flush: 'sync' },
    courtCount: { handler: 'persistWorkingRoster', flush: 'sync' },
    roundCount: { handler: 'persistWorkingRoster', flush: 'sync' }
  },

  computed: {
    compactFormats() { return this.formatChoices.map(({value,label})=>({value,label})); },
    levelCounts() { return this.countLevels(this.todaySkills.entries); },
    draftCounts() { return this.countLevels(this.levelDraft); },
    duplicateGuidance() {
      const seen = new Set(), duplicates = new Set();
      for (const {name} of this.players) { const key = name.normalize('NFKC').toLowerCase(); if(seen.has(key)) duplicates.add(name); seen.add(key); }
      return duplicates.size ? `Add an identifier for players with the same name (${[...duplicates].join(', ')}), such as Alex M and Alex R. No players have been removed.` : '';
    },
    skillMissing() { return this.playFormat === 'standard' ? 0 : this.todaySkills.entries.filter(p => !p.skillLevel).length; },
    skillGuidance() { return this.skillMissing ? `Assign A or B to ${this.skillMissing} remaining ${this.skillMissing === 1 ? 'player' : 'players'} to use ${PLAY_FORMATS[this.playFormat].label}.` : ''; },
    skillSummary() {
      if (this.playFormat === 'standard' || this.skillMissing || this.players.length < 8) return '';
      if (this.players.length > this.courtCount * 4) return 'Court composition varies with fair sit-outs. All players keep their turn to play.';
      const a = this.todaySkills.entries.filter(p => p.skillLevel === 'A').length;
      const c = composition(a, this.players.length-a, this.playFormat);
      const courts = n => `${n} ${n === 1 ? 'court' : 'courts'}`;
      return this.playFormat === 'balanced'
        ? `${courts(c.balanced)} with A+B teams available.${c.a+c.b ? ` ${courts(c.a+c.b)} with same-level teams needed.` : ''}${c.overflow ? ' 1 mixed exception court needed.' : ''}`
        : `${courts(c.a)} for A · ${courts(c.b)} for B · ${courts(c.overflow)} with mixed overflow.`;
    },
    selectedSwapSide() {
      const { court, player } = this.subModal;
      const index = court?.players.findIndex(p => p.id === player?.id) ?? -1;
      return index < 0 ? '' : index < 2 ? 'Serving' : 'Receiving';
    },

    swapPlayerGroups() {
      const { round, player } = this.subModal;
      if (!round || round.closed) return [];

      const groups = round.courts.map(court => ({
        key: `court-${court.courtNumber}`,
        label: `Court ${court.courtNumber}`,
        players: court.players.map((p, index) => ({
          player: p,
          side: index < 2 ? 'Serving' : 'Receiving'
        })).filter(option => option.player.id !== player?.id)
      })).filter(group => group.players.length);

      if (round.sitOut.length) {
        groups.unshift({
          key: 'sit-out',
          label: 'Sitting Out',
          players: round.sitOut.map(p => ({ player: p, side: '' }))
            .filter(option => option.player.id !== player?.id)
        });
      }
      return groups;
    },

    showNumbers: {
      get() {
        return settings.showNumbers;
      },

      set(value) {
        setShowNumbers(value);
      }
    },

    players() {
      return this.namesText
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean)
        .map((name, i) => ({
          id: i + 1,
          name,
          sitOuts: 0,
          lastSatRound:
            Number.NEGATIVE_INFINITY
        }));
    },

    canGenerate() {
      return (
        !this.schedule.length && !this.duplicateGuidance && this.players.length >= 8 &&
        this.players.length <= 24 &&
        this.courtCount > 0 &&
        this.roundCount > 0 && !this.skillMissing
      );
    },

    rosterGuidance() {
      const count = this.players.length;

      if (count > 0 && count < 8) {
        const needed = 8 - count;
        return `Add ${needed} more ${needed === 1 ? 'player' : 'players'} to generate assignments.`;
      }

      if (count > 24) {
        const excess = count - 24;
        return `Maximum 24 players. Remove ${excess} ${excess === 1 ? 'player' : 'players'} to continue.`;
      }

      return '';
    },

    fullCourtCount() {
      return Math.floor(this.players.length / 4);
    },

    unfilledCourtCount() {
      return Math.max(0, this.courtCount - this.fullCourtCount);
    },

    courtCapacityGuidance() {
      if (
        this.players.length < 8 ||
        this.players.length > 24 ||
        this.unfilledCourtCount === 0
      ) {
        return '';
      }

      return `${this.players.length} players can fill ${this.fullCourtCount} ${this.fullCourtCount === 1 ? 'court' : 'courts'}. ${this.unfilledCourtCount} additional ${this.unfilledCourtCount === 1 ? 'court' : 'courts'} will not be used.`;
    },

    hasOpenRounds() {
      return this.schedule.some(
        round => !round.closed
      );
    },

    // Always keep rounds in their original numbered order.
    // Completing a round should not move it elsewhere.
    sortedSchedule() {
      return [...this.schedule].sort(
        (a, b) =>
          a.index - b.index
      );
    }
  },

  methods: {
    countLevels(entries) { return {A:entries.filter(p=>p.skillLevel==='A').length,B:entries.filter(p=>p.skillLevel==='B').length,unassigned:entries.filter(p=>!p.skillLevel).length}; },
    levelLocked(id) { return this.schedule.length > 0 && this.sessionSkills.some(p=>p.id===id); },
    openLevelEditor() { this.levelDraft = this.todaySkills.entries.map(p=>({...p})); this.levelEditorError=''; this.levelEditorOpen=true; },
    assignUnassigned(level) { this.levelDraft=this.levelDraft.map(p=>!p.skillLevel && !this.levelLocked(p.id)?{...p,skillLevel:level}:p); },
    async resetDraftLevels() {
      const alert=await alertController.create({header:"Reset today's editable levels?",message:'This clears levels in this draft only. Apply keeps the changes; Cancel discards them. Saved defaults and active-session levels stay unchanged.',cssClass:'saved-roster-overlay',buttons:[{text:'Cancel',role:'cancel'},{text:'Reset',role:'confirm'}]});
      await alert.present(); if((await alert.onDidDismiss()).role==='confirm') this.levelDraft=this.levelDraft.map(p=>this.levelLocked(p.id)?p:{...p,skillLevel:null});
    },
    applyLevelDraft() {
      const entries=this.todaySkills.entries.map(p=>{ const draft=this.levelDraft.find(d=>d.id===p.id && d.name===p.name); return draft&&!this.levelLocked(p.id)?{...p,skillLevel:draft.skillLevel}:p; });
      const snapshot=this.rosterPersistence.snapshot();
      const result=this.rosterPersistence.saveAtomic({...snapshot.data,workingRoster:{...snapshot.data.workingRoster,skillEntries:entries}});
      if(result.status!=='ready') {this.levelEditorError='Levels could not be saved. Your changes remain here. Try again or Cancel.';return;}
      this.todaySkills.entries=entries; this.levelEditorOpen=false;
    },
    syncTodaySkills() {
      this.todaySkills = reconcileToday(this.namesText, this.todaySkills.entries, this.rosterPersistence.snapshot().data.players, this.todaySkills.nextId);
    },
    setTodayLevel(id, level) {
      if (this.schedule.length && this.sessionSkills.some(p => p.id === id)) return;
      this.todaySkills.entries = this.todaySkills.entries.map(p => p.id === id ? { ...p, skillLevel: level } : p);
      this.persistWorkingRoster();
    },
    skillCourtLabel(court) {
      const a = court.players.filter(p=>p.skillLevel==='A').length;
      if(this.sessionFormat==='standard')return '';
      if(a===4)return 'A court';
      if(a===0)return 'B court';
      if(this.sessionFormat==='grouped')return 'Mixed overflow';
      return a===2 && court.players[0].skillLevel!==court.players[1].skillLevel && court.players[2].skillLevel!==court.players[3].skillLevel ? 'Balanced Mix' : 'Mixed exception';
    },
    openPlayerSelector() {
      this.selectorOpen = true;
    },

    async openSaveRoster() {
      const snapshot = this.rosterPersistence.snapshot();
      const review = reviewRosterImport(snapshot.data, this.namesText);

      if (review.error) {
        this.showMessage(review.error);
        return;
      }

      const countMsg =
        `${review.entries.length} ${review.entries.length === 1 ? 'player' : 'players'} · ` +
        `${review.newCount} new · ${review.existingCount} already saved.`;

      const alert = await alertController.create({
        header: 'Save Players & Roster',
        subHeader: countMsg,
        cssClass: 'saved-roster-overlay',
        message: 'Enter a name for this roster.',
        inputs: [{
          name: 'rosterName',
          type: 'text',
          placeholder: 'e.g. Tuesday Morning',
          attributes: { autocomplete: 'off', 'aria-label': 'Roster name' }
        }],
        buttons: [
          { text: 'Cancel', role: 'cancel' },
          {
            text: 'Save Roster',
            cssClass: 'roster-confirm-action',
            handler: (inputData) => {
              const name = (inputData.rosterName ?? '').trim();
              if (!name) {
                const message = alert.querySelector('.alert-message');
                message?.setAttribute('role', 'alert');
                message?.setAttribute('aria-live', 'assertive');
                alert.message = 'Enter a roster name to continue.';
                const input = alert.querySelector('input');
                input?.setAttribute('aria-invalid', 'true');
                if (message?.id) input?.setAttribute('aria-describedby', message.id);
                input?.focus();
                return false;
              }
              this.executeSaveRoster(name);
            }
          }
        ]
      });

      await alert.present();
    },

    executeSaveRoster(rosterName) {
      try {
        const snapshot = this.rosterPersistence.snapshot();
        const next = saveRosterFromText(snapshot.data, {
          namesText: this.namesText,
          mode: 'new',
          rosterName
        });
        const result = this.rosterPersistence.saveAtomic(next);
        const count = this.players.length;
        const msg = `"${rosterName}" saved with ${count} player${count === 1 ? '' : 's'}.`;
        this.showMessage(
          result.status === 'ready' ? msg : msg + ' (memory only — storage unavailable)',
          result.status === 'ready' ? 'alert alert-success' : 'alert alert-warning'
        );
      } catch (error) {
        this.showMessage(error.message);
      }
    },
    applySavedRoster(selection) {
      try {
        this.namesText = prepareRosterSelection({
          ...selection,
          data: this.rosterPersistence.snapshot().data,
          namesText: this.namesText,
          hasAssignments: this.schedule.length > 0
        });
        this.todaySkills.entries = applySavedDefaults(this.todaySkills.entries, this.rosterPersistence.snapshot().data.players, selection.playerIds);
        this.persistWorkingRoster();
        this.selectorOpen = false;
      } catch (error) {
        this.showMessage(error.message, 'alert alert-warning');
      }
    },

    persistWorkingRoster() {
      const result = this.rosterPersistence.saveWorkingRoster({
        namesText: this.namesText,
        courtCount: this.courtCount,
        roundCount: this.roundCount,
        playFormat: this.playFormat,
        skillEntries: this.todaySkills.entries,
        nextSkillId: this.todaySkills.nextId
      });
      this.rosterStorageStatus = result.status;
      this.warnIfRosterNotSaved();
    },

    warnIfRosterNotSaved() {
      if (this.rosterStorageStatus === 'ready' || this.rosterStorageWarningShown) return;
      this.rosterStorageWarningShown = true;
      this.showMessage(
        'Roster saving is unavailable. You can keep playing, but changes may not be kept after closing the app. Existing saved data has been left untouched.',
        'alert alert-warning'
      );
    },

    dismissSwapHint() {
      this.swapHintDismissed = true;
      try { localStorage.setItem('ptf.swapHint.dismissed.v1', 'true'); }
      catch { /* Dismiss for this session when storage is unavailable. */ }
    },

    async completeRoundAndFocus(round) {
      this.completeRound(round);
      await this.$nextTick();
      const nextRound = this.sortedSchedule.find(item =>
        item.index > round.index && !item.closed
      );
      await this.focusRound(nextRound || round);
    },

    async focusRound(round) {
      if (!round) return;
      const header = this.$el.querySelector('#round-header-' + round.index);
      if (!header?.isConnected) return;
      const content = header.closest('ion-content');
      const scroll = await content?.getScrollElement?.();
      const page = header.closest('.page-container');
      const inset = () => page ? parseFloat(getComputedStyle(page).paddingTop) || 0 : 0;
      let cancelled = false;
      const cancel = () => { cancelled = true; };
      const events = ['touchstart', 'pointerdown', 'wheel', 'keydown'];
      events.forEach(event => window.addEventListener(event, cancel, { passive: true, capture: true }));
      const oldAnchor = scroll?.style.overflowAnchor;
      const oldMargin = header.style.scrollMarginTop;
      try {
        if (scroll) scroll.style.overflowAnchor = 'none';
        header.style.scrollMarginTop = `${inset()}px`;
        header.focus({ preventScroll: true });
        // Align every scrollable ancestor, including the document if the
        // native viewport has moved. Ionic alone cannot correct an outer scroll.
        header.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
        // Recheck the actual visible position after focus/collapse settles.
        // Stop immediately if the user starts another interaction.
        for (const delay of [0, 100, 250]) {
          if (delay) await new Promise(resolve => setTimeout(resolve, delay));
          await new Promise(resolve => requestAnimationFrame(resolve));
          if (cancelled || !header.isConnected) break;
          if (scroll && content?.scrollToPoint) {
            const visibleTop = Math.max(scroll.getBoundingClientRect().top,
              window.visualViewport?.offsetTop || 0) + inset();
            const error = header.getBoundingClientRect().top - visibleTop;
            const maxTop = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
            const target = Math.min(maxTop, Math.max(0, scroll.scrollTop + error));
            if (Math.abs(target - scroll.scrollTop) > 1) {
              await content.scrollToPoint(0, target, 0);
            }
          }
        }
      } finally {
        events.forEach(event => window.removeEventListener(event, cancel, true));
        if (scroll) scroll.style.overflowAnchor = oldAnchor;
        header.style.scrollMarginTop = oldMargin;
      }
    },

    showMessage(
      text,
      type = 'alert alert-danger'
    ) {
      let color = 'danger';

      if (type.includes('success')) {
        color = 'success';
      } else if (type.includes('warning')) {
        color = 'warning';
      } else if (type.includes('info')) {
        color = 'primary';
      }

      this.toast.message = text;
      this.toast.color = color;
      this.toast.duration = 4000;
      this.toast.show = true;
    },

    openSettingsModal() {
      this.settingsModal.show = true;
    },

    closeSettingsModal() {
      this.settingsModal.show = false;
    },

    closeRateModal() {
      this.rateModal.show = false;
    },

    handleRateNow() {
      markRated();
      this.closeRateModal();
      openRateApp();
    },

    handleRateLater() {
      // Counter stays intact; prompt fires again at the next milestone.
      this.closeRateModal();
    },

    handleRateDecline() {
      markDeclined();
      this.closeRateModal();
    },

    scrollToTop() {
      const content =
        document.querySelector(
          '.app-content'
        );

      if (
        content &&
        typeof content.scrollToTop ===
          'function'
      ) {
        content.scrollToTop(300);
      } else {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }
    },

    async handleRosterInput() {
      if (!this.isMobile) {
        return;
      }

      await this.$nextTick();

      window.setTimeout(async () => {
        const textarea =
          this.$refs.rosterTextarea?.$el ||
          this.$refs.rosterTextarea;

        const content =
          document.querySelector(
            '.app-content'
          );

        if (
          !textarea ||
          !content ||
          typeof content.getScrollElement !==
            'function'
        ) {
          return;
        }

        const scrollElement =
          await content.getScrollElement();

        const rect =
          textarea.getBoundingClientRect();

        const viewportHeight =
          window.visualViewport?.height ||
          window.innerHeight;

        // Leave room above the fixed mobile navigation
        // and a little breathing room below the cursor.
        const visibleBottom =
          viewportHeight - 100;

        if (
          rect.bottom >
          visibleBottom
        ) {
          const scrollAmount =
            rect.bottom -
            visibleBottom;

          scrollElement.scrollBy({
            top: scrollAmount,
            behavior: 'smooth'
          });
        }
      }, 75);
    },

    async preprocessImageForOcr(file) {
      const imageUrl =
        URL.createObjectURL(file);

      try {
        const image =
          await new Promise(
            (resolve, reject) => {
              const img = new Image();

              img.onload = () =>
                resolve(img);

              img.onerror = () =>
                reject(
                  new Error(
                    'Unable to load image.'
                  )
                );

              img.src = imageUrl;
            }
          );

        /*
         * Keep enough resolution for OCR while avoiding
         * unnecessarily huge camera images.
         */
        const maxDimension = 2200;

        const scale = Math.min(
          1,
          maxDimension /
            Math.max(
              image.naturalWidth,
              image.naturalHeight
            )
        );

        const width = Math.max(
          1,
          Math.round(
            image.naturalWidth * scale
          )
        );

        const height = Math.max(
          1,
          Math.round(
            image.naturalHeight * scale
          )
        );

        const canvas =
          document.createElement('canvas');

        canvas.width = width;
        canvas.height = height;

        const context =
          canvas.getContext(
            '2d',
            {
              willReadFrequently: true
            }
          );

        if (!context) {
          throw new Error(
            'Unable to prepare image.'
          );
        }

        context.drawImage(
          image,
          0,
          0,
          width,
          height
        );

        const imageData =
          context.getImageData(
            0,
            0,
            width,
            height
          );

        const pixels =
          imageData.data;

        /*
         * Convert to grayscale and increase contrast.
         * This helps compensate for uneven lighting and
         * makes printed text stand out from the paper.
         */
        for (
          let i = 0;
          i < pixels.length;
          i += 4
        ) {
          const gray =
            (pixels[i] * 0.299) +
            (pixels[i + 1] * 0.587) +
            (pixels[i + 2] * 0.114);

          /*
           * Stretch midtones around the center rather than
           * using a hard black/white threshold. A hard
           * threshold can destroy thin letters or text in
           * shadows.
           */
          const contrasted =
            Math.max(
              0,
              Math.min(
                255,
                ((gray - 128) * 1.45) +
                  128
              )
            );

          pixels[i] = contrasted;
          pixels[i + 1] = contrasted;
          pixels[i + 2] = contrasted;
        }

        context.putImageData(
          imageData,
          0,
          0
        );

        return await new Promise(
          (resolve, reject) => {
            canvas.toBlob(
              blob => {
                if (blob) {
                  resolve(blob);
                } else {
                  reject(
                    new Error(
                      'Unable to prepare image.'
                    )
                  );
                }
              },
              'image/jpeg',
              0.92
            );
          }
        );
      } finally {
        URL.revokeObjectURL(
          imageUrl
        );
      }
    },

    cleanOcrName(line) {
      return line
        .normalize('NFC')
        .replace(
          /[|_~^*={}<>[\]\\/]+/g,
          ' '
        )
        .replace(
          /^[^\p{L}]+|[^\p{L}.'’-]+$/gu,
          ''
        )
        .replace(/\s+/g, ' ')
        .trim();
    },

    isLikelyPlayerName(line) {
      if (
        !line ||
        line.length > 50 ||
        !/\p{L}/u.test(line)
      ) {
        return false;
      }

      const letters =
        (
          line.match(
            /\p{L}/gu
          ) || []
        ).length;

      const digits =
        (
          line.match(/\d/g) ||
          []
        ).length;

      const suspicious =
        (
          line.match(
            /[^\p{L}\p{M}\s.'’\-\d]/gu
          ) || []
        ).length;

      return (
        letters >= 2 &&
        digits <= 1 &&
        suspicious === 0 &&
        letters / line.length >= 0.55
      );
    },

    parseOcrNames(text) {
      const seen = new Set();

      return text
        .split(/\r?\n/)
        .map(this.cleanOcrName)
        .filter(
          this.isLikelyPlayerName
        )
        .filter(name => {
          const key =
            name.toLocaleLowerCase();

          if (seen.has(key)) {
            return false;
          }

          seen.add(key);
          return true;
        });
    },

    async handleImageUpload(event) {
      const input = event.target;
      const file =
        input.files?.[0];

      if (
        !file ||
        this.isProcessing
      ) {
        return;
      }

      let worker = null;

      this.isProcessing = true;
      this.ocrProgress =
        'Preparing photo...';

      try {
        const preparedImage =
          await this
            .preprocessImageForOcr(
              file
            );

        this.ocrProgress =
          'Initializing OCR...';

        worker =
          await createWorker('eng');

        this.ocrProgress =
          'Reading names...';

        const result =
          await worker.recognize(
            preparedImage
          );

        const text =
          result?.data?.text ||
          '';

        const extractedNames =
          this.parseOcrNames(
            text
          );

        if (
          extractedNames.length
        ) {
          const existingNames =
            this.namesText
              .split('\n')
              .map(
                name =>
                  name.trim()
              )
              .filter(Boolean);

          const existingKeys =
            new Set(
              existingNames.map(
                name =>
                  name
                    .toLocaleLowerCase()
              )
            );

          const newNames =
            extractedNames.filter(
              name =>
                !existingKeys.has(
                  name
                    .toLocaleLowerCase()
                )
            );

          if (newNames.length) {
            this.namesText =
              [
                ...existingNames,
                ...newNames
              ].join('\n');

            this.showMessage(
              `Found ${newNames.length} likely player ${
                newNames.length === 1
                  ? 'name'
                  : 'names'
              }. Please review the roster before generating rounds.`,
              'alert alert-success'
            );
          } else {
            this.showMessage(
              'Text was found, but no new player names were detected. Try a clearer photo or enter the names manually.',
              'alert alert-warning'
            );
          }
        } else {
          this.showMessage(
            'No clear player names were detected. Try brighter, even lighting and leave some space between names.',
            'alert alert-warning'
          );
        }
      } catch (error) {
        console.error(
          'OCR Error:',
          error
        );

        this.showMessage(
          'Unable to read names from that image. Please try another photo or enter the player names manually.',
          'alert alert-danger'
        );
      } finally {
        if (worker) {
          try {
            await worker
              .terminate();
          } catch (
            terminateError
          ) {
            console.warn(
              'OCR worker cleanup error:',
              terminateError
            );
          }
        }

        this.isProcessing = false;
        this.ocrProgress = '';

        if (input) {
          input.value = '';
        }
      }
    },

    generate() {
      if (this.schedule.length) { this.showMessage('Use Regenerate Open Rounds to preserve completed rounds, or confirm Start New Session.'); return; }
      if (this.duplicateGuidance) { this.showMessage(this.duplicateGuidance); return; }
      if (this.skillMissing) { this.showMessage(this.skillGuidance); return; }
      if (
        !this.players ||
        this.players.length < 8 ||
        this.players.length > 24
      ) {
        this.showMessage(
          'Please enter between 8 and 24 player names.'
        );

        return;
      }

      if (
        !this.courtCount ||
        this.courtCount < 1
      ) {
        this.showMessage(
          'Please select a valid number of courts.'
        );

        return;
      }

      if (
        !this.roundCount ||
        this.roundCount < 1
      ) {
        this.showMessage(
          'Please select a valid number of rounds.'
        );

        return;
      }

      const people =
        this.namesText
          .split('\n')
          .map(
            name =>
              name.trim()
          )
          .filter(
            name =>
              name.length > 0
          );

      if (
        people.length === 0
      ) {
        this.showMessage(
          'Please enter valid names.'
        );

        return;
      }

      this.sessionFormat = this.playFormat;
      this.sessionSkills = this.todaySkills.entries.map((p, index)=>({...p, rosterNumber: index + 1}));
      const roster =
        this.players.map(
          p => ({
            ...p
          })
        );

      if (this.sessionFormat !== 'standard') roster.splice(0, roster.length, ...this.sessionSkills.map(p=>({...p,sitOuts:0,lastSatRound:-Infinity})));

      const partnerCount =
        new Map();

      const opponentCount =
        new Map();

      const individualOpponentCount =
        new Map();

      const rounds = [];

      for (
        let r = 1;
        r <= this.roundCount;
        r++
      ) {
        const round =
          buildSkillRound(
            roster,
            r,
            this.courtCount,
            partnerCount,
            opponentCount,
            individualOpponentCount, this.sessionFormat
          );

        round.sitOut.forEach(
          p => {
            const rp =
              roster.find(
                x =>
                  x.id === p.id
              );

            if (rp) {
              rp.sitOuts += 1;
              rp.lastSatRound =
                r;
            }
          }
        );

        rounds.push(round);
      }

      this.schedule =
        rounds;

      // A brand-new schedule should begin fully expanded.
      this.expandedRounds = {};

      this.showMessage(
        'Successfully generated ' +
          this.roundCount +
          ' rounds of court assignments!',
        'alert alert-success'
      );
      this.$nextTick(() => this.focusRound(rounds[0]));
    },

    async confirmClearAssignments() {
      const alert = await alertController.create({
        header: 'Clear all assignments?', cssClass: 'saved-roster-overlay',
        message: "Removes all open and completed rounds. Today's names and your saved library stay unchanged.",
        buttons: [{ text: 'Cancel', role: 'cancel' }, { text: 'Clear assignments', role: 'confirm', cssClass: 'roster-destructive-action' }]
      });
      await alert.present();
      if ((await alert.onDidDismiss()).role === 'confirm') this.clearAll();
    },

    async clearRoster() {
      const alert = await alertController.create({
        header: 'Clear today’s roster?',
        cssClass: 'saved-roster-overlay',
        message: this.schedule.length
          ? 'This clears today’s names and all court assignments, including completed rounds. Saved players and saved rosters stay unchanged.'
          : 'This clears today’s names. Saved players and saved rosters stay unchanged.',
        buttons: [{ text: 'Cancel', role: 'cancel' }, { text: 'Clear today’s roster', role: 'confirm', cssClass: 'roster-destructive-action' }]
      });
      await alert.present();
      if ((await alert.onDidDismiss()).role !== 'confirm') return;
      this.namesText = '';
      this.schedule = [];
      this.expandedRounds = {};

      this.closeSubModal();

      this.showMessage(
        'Player roster and court assignments cleared.',
        'alert alert-success'
      );
    },

    clearAll() {
      this.schedule = [];
      this.expandedRounds = {};

      this.showMessage(
        'Court assignments cleared.',
        'alert alert-success'
      );
    },

    // ---------------------------------------------------------
    // ROUND STATUS / DISPLAY
    // ---------------------------------------------------------

    isRoundExpanded(round) {
      return (
        this.expandedRounds[
          round.index
        ] !== false
      );
    },

    toggleRoundExpanded(round) {
      this.expandedRounds[
        round.index
      ] =
        !this.isRoundExpanded(
          round
        );
    },

    completeRound(round) {
      // Preserve the existing "closed" business state
      // because regeneration already uses it to protect
      // completed rounds.
      round.closed = true;

      // Collapse in place without moving the round.
      this.expandedRounds[
        round.index
      ] = false;

      // Prompt to rate after a full game (all rounds done).
      if (this.schedule.every(r => r.closed)) {
        if (recordGameCompleted()) {
          this.$nextTick(() => { void requestCompletionReview(() => { this.rateModal.show = true; }); });
        }
      }
    },

    markRoundOpen(round) {
      round.closed = false;

      // When intentionally reopened, show its assignments.
      this.expandedRounds[
        round.index
      ] = true;
    },

    // ---------------------------------------------------------
    // PLAYER SWAPS
    // ---------------------------------------------------------

    openSubModal(
      round,
      court,
      player
    ) {
      if (
        round.closed || !this.schedule.includes(round) ||
        !round.courts.includes(court) ||
        !court.players.some(p => p.id === player.id)
      ) return;

      this.subModal = {
        show: true,
        round,
        court,
        player
      };
    },

    closeSubModal() {
      this.subModal = {
        show: false,
        round: null,
        court: null,
        player: null
      };
    },

    confirmSubstitution(targetPlayer) {
      const { round, court, player } = this.subModal;
      // Recheck at confirmation: the dialog may refer to a stale or closed round.
      if (
        !round || round.closed || !this.schedule.includes(round) ||
        !court || !round.courts.includes(court) || !player ||
        !targetPlayer || targetPlayer.id === player.id
      ) return;

      const sourceIndex = court.players.findIndex(p => p.id === player.id);
      const targetCourt = round.courts.find(c =>
        c.players.some(p => p.id === targetPlayer.id)
      );
      const targetPlayers = targetCourt ? targetCourt.players : round.sitOut;
      const targetIndex = targetPlayers.findIndex(p => p.id === targetPlayer.id);
      if (sourceIndex < 0 || targetIndex < 0) return;

      const source = court.players[sourceIndex];
      const target = targetPlayers[targetIndex];
      court.players.splice(sourceIndex, 1, { ...target });
      targetPlayers.splice(targetIndex, 1, { ...source });

      // Regeneration reads completed-round team IDs for fairness history.
      for (const affectedCourt of new Set([court, targetCourt].filter(Boolean))) {
        affectedCourt.team1Ids = affectedCourt.players.slice(0, 2).map(p => p.id);
        affectedCourt.team2Ids = affectedCourt.players.slice(2, 4).map(p => p.id);
      }

      this.closeSubModal();
      this.showMessage(
        targetCourt
          ? `${source.name} and ${target.name} swapped for Round ${round.index}.`
          : `${target.name} moved to Court ${court.courtNumber}; ${source.name} is sitting out for Round ${round.index}.`,
        'alert alert-success'
      );
    },

    // ---------------------------------------------------------
    // REGENERATE OPEN ROUNDS
    // ---------------------------------------------------------

    regenerateRemaining() {
      if (this.duplicateGuidance) { this.showMessage(this.duplicateGuidance); return; }
      if (this.sessionFormat !== 'standard') {
        if(this.players.length < 8 || this.players.length > 24 || this.skillMissing) { this.showMessage(this.skillGuidance || 'Please enter between 8 and 24 player names.'); return; }
        const roster = this.todaySkills.entries.map((p, index)=>({...p,rosterNumber: index + 1,skillLevel:this.sessionSkills.find(old=>old.id===p.id)?.skillLevel ?? p.skillLevel}));
        this.schedule = regenerateSkillSchedule(this.schedule,roster,this.courtCount,this.sessionFormat);
        this.sessionSkills = roster.map(p=>({...p}));
        this.showMessage('Open rounds regenerated using the session skill levels. Completed rounds are unchanged.', 'alert alert-success');
        return;
      }
      if (
        !this.players ||
        this.players.length < 8
      ) {
        this.showMessage(
          'Please enter at least 8 players to regenerate rounds.'
        );

        return;
      }

      const partnerCount =
        new Map();

      const opponentCount =
        new Map();

      const individualOpponentCount =
        new Map();

      const roster =
        this.players.map(
          p => ({
            ...p,
            sitOuts: 0,
            lastSatRound:
              Number.NEGATIVE_INFINITY
          })
        );

      this.schedule.forEach(
        round => {
          if (
            round.closed
          ) {
            round.courts.forEach(
              court => {
                if (
                  court.players.length >=
                  4
                ) {
                  if (
                    court.team1Ids &&
                    court.team2Ids
                  ) {
                    const [a, b] =
                      court.team1Ids;

                    const [c, d] =
                      court.team2Ids;

                    const pk1 =
                      keyPair(
                        a,
                        b
                      );

                    const pk2 =
                      keyPair(
                        c,
                        d
                      );

                    partnerCount.set(
                      pk1,
                      (
                        partnerCount.get(
                          pk1
                        ) || 0
                      ) + 1
                    );

                    partnerCount.set(
                      pk2,
                      (
                        partnerCount.get(
                          pk2
                        ) || 0
                      ) + 1
                    );

                    const mk =
                      keyMatchup(
                        [
                          { id: a },
                          { id: b }
                        ],
                        [
                          { id: c },
                          { id: d }
                        ]
                      );

                    opponentCount.set(
                      mk,
                      (
                        opponentCount.get(
                          mk
                        ) || 0
                      ) + 1
                    );

                    [
                      [a, c],
                      [a, d],
                      [b, c],
                      [b, d]
                    ].forEach(
                      ([x, y]) => {
                        const ik =
                          keyPair(
                            x,
                            y
                          );

                        individualOpponentCount.set(
                          ik,
                          (
                            individualOpponentCount.get(
                              ik
                            ) || 0
                          ) + 1
                        );
                      }
                    );
                  } else {
                    const p =
                      court.players;

                    const pk1 =
                      keyPair(
                        p[0].id,
                        p[1].id
                      );

                    const pk2 =
                      keyPair(
                        p[2].id,
                        p[3].id
                      );

                    partnerCount.set(
                      pk1,
                      (
                        partnerCount.get(
                          pk1
                        ) || 0
                      ) + 1
                    );

                    partnerCount.set(
                      pk2,
                      (
                        partnerCount.get(
                          pk2
                        ) || 0
                      ) + 1
                    );
                  }
                }
              }
            );

            round.sitOut.forEach(
              p => {
                const rp =
                  roster.find(
                    x =>
                      x.id ===
                      p.id
                  );

                if (rp) {
                  rp.sitOuts +=
                    1;

                  rp.lastSatRound =
                    round.index;
                }
              }
            );
          }
        }
      );

      const newSchedule =
        [];

      let roundIndex =
        1;

      this.schedule.forEach(
        existingRound => {
          if (
            existingRound.closed
          ) {
            newSchedule.push({
              ...existingRound,
              index:
                roundIndex
            });
          } else {
            const newRound =
              buildRound(
                roster,
                roundIndex,
                this.courtCount,
                partnerCount,
                opponentCount,
                individualOpponentCount
              );

            newRound.sitOut.forEach(
              p => {
                const rp =
                  roster.find(
                    x =>
                      x.id ===
                      p.id
                  );

                if (rp) {
                  rp.sitOuts +=
                    1;

                  rp.lastSatRound =
                    roundIndex;
                }
              }
            );

            newSchedule.push(
              newRound
            );
          }

          roundIndex++;
        }
      );

      this.schedule =
        newSchedule;

      this.showMessage(
        'Successfully regenerated open rounds with the current player roster!',
        'alert alert-success'
      );
    }
  }
};
</script>

<style scoped>
.saved-library-button { height: auto; min-height: 2.75rem; max-width: 100%; white-space: normal; margin: 0 0 1rem; }
.saved-library-button::part(native) { white-space: normal; padding: .75rem 1rem; }
.saved-library-action-content { display: flex; align-items: center; gap: .75rem; min-width: 0; text-align: left; line-height: 1.4; }
.saved-library-action-content > span:last-child { min-width: 0; overflow-wrap: break-word; }
.saved-library-action-icon { display: grid; place-items: center; width: 3rem; height: 3rem; flex: 0 0 3rem; border-radius: .875rem; background: #ddedc4; color: var(--ion-color-primary); }
.saved-library-action-icon ion-icon { width: 1.625rem; height: 1.625rem; }
.saved-roster-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .75rem; margin-bottom: 1rem; }
.saved-roster-actions .saved-library-button { margin: 0; }
.saved-roster-actions .saved-library-action-content { width: 100%; }

/* =========================================================
   BASE / OVERFLOW SAFETY
========================================================= */

.home-page {
  width: 100%;
  min-width: 0;
  overflow-x: hidden;
}

.home-page *,
.home-page *::before,
.home-page *::after {
  box-sizing: border-box;
}

.app-eyebrow,
.section-eyebrow {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.11em;
  color: #198754;
}

.app-eyebrow {
  font-size: 0.75rem;
  letter-spacing: 0.12em;
}

.page-heading {
  max-width: 760px;
  margin-left: auto;
  margin-right: auto;
}
.home-brand-heading {
  display: flex;
  align-items: center;
  justify-content: center;

  gap: 1rem;

  text-align: left;
}

.home-brand-logo {
  width: 58px;
  height: 58px;

  flex: 0 0 58px;

  object-fit: contain;
}

.home-heading-copy {
  min-width: 0;
}

@media (max-width: 575.98px) {
  .home-brand-heading {
    gap: 0.75rem;

    justify-content: flex-start;
  }

  .home-brand-logo {
    width: 52px;
    height: 52px;

    flex-basis: 52px;
  }

  .home-heading-copy .page-title {
    font-size: clamp(
      1.55rem,
      7vw,
      2rem
    );
  }
}

.page-title {
  font-size: clamp(
    1.7rem,
    5vw,
    2.5rem
  );

  font-weight: 700;
  line-height: 1.15;

  overflow-wrap: anywhere;
}

.page-subtitle {
  font-size: 1rem;
  line-height: 1.5;
}

/* =========================================================
   GAME SETUP
========================================================= */

.setup-card {
  width: 100%;
  margin: 0;

  border-radius: 1rem;

  background: #ffffff;

  box-shadow:
    0 3px 14px
    rgba(0, 0, 0, 0.08);
}

.setup-card-content {
  padding: 1.5rem;
}

.setup-heading {
  display: flex;
  align-items: center;

  gap: 0.75rem;

  min-width: 0;

  border-bottom:
    1px solid #dee2e6;

  padding-bottom: 1rem;
  margin-bottom: 1.5rem;
}

.setup-heading-text {
  min-width: 0;
}

.setup-eyebrow {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.09em;
  color: #0e4b2e;
  margin-bottom: 0.2rem;
}

.setup-icon {
  width: 44px;
  height: 44px;

  display: inline-flex;
  align-items: center;
  justify-content: center;

  flex: 0 0 44px;

  border-radius: 50%;

  background: #e9f7ef;
  color: #0e4b2e;
}

.setup-icon ion-icon {
  font-size: 1.4rem;
}

.roster-section {
  min-width: 0;
  margin-bottom: 1.5rem;
}

.roster-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;

  gap: 1rem;

  min-width: 0;

  margin-bottom: 0.65rem;
}

.roster-heading-copy {
  min-width: 0;
}

.roster-heading-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;

  gap: 0.35rem;

  flex-shrink: 0;
}
  .roster-instruction {
  margin-top: 0.2rem;
  color: #495057;
  font-size: 0.95rem;
  font-weight: 600;
}
.clear-roster-button {
  --color: #6c757d;
  --padding-start: 0.45rem;
  --padding-end: 0.45rem;

  min-height: 44px;
  margin: 0;

  font-size: 0.85rem;
  font-weight: 600;
  text-transform: none;
}

.setting-label {
  display: block;

  font-size: 0.8rem;
  font-weight: 700;

  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.roster-label {
  margin-bottom: 0.15rem;
}

.player-count {
  flex-shrink: 0;

  white-space: nowrap;

  font-weight: 600;
  color: #6c757d;
}

.player-count-ready {
  color: #198754;
}
.roster-input-wrapper {
  position: relative;
  margin-top: 0.75rem;
}

.player-count-floating {
  position: absolute;
  right: 0.75rem;
  bottom: 2.4rem;
  z-index: 2;

  padding: 0.25rem 0.55rem;

  border: 1px solid #ced4da;
  border-radius: 999px;

  background: rgba(255, 255, 255, 0.94);

  font-size: 0.85rem;
  line-height: 1.2;

  pointer-events: none;
}

.roster-textarea {
  --background: #fbfdf8;
  --border-color: #0e4b2e;
  --border-width: 2px;
  --border-radius: 0.75rem;
  --highlight-color-focused: #198754;

  --padding-start: 0.9rem;
  --padding-end: 0.9rem;
  --padding-top: 0.85rem;
  --padding-bottom: 0.85rem;

  width: 100%;
  margin-top: 0;

  font-size: 1rem;
  line-height: 1.55;
}

.roster-textarea::part(native) {
  font-size: 1rem;
}

.scan-button {
  --border-color: #198754;
  --color: #146c43;
  --border-radius: 0.75rem;
  --border-width: 1px;

  min-height: 50px;

  margin-top: 1rem;

  font-weight: 600;
  text-transform: none;
}

.settings-grid {
  display: grid;

  grid-template-columns:
    repeat(2, minmax(0, 1fr));

  gap: 1rem;

  margin-bottom: 1.5rem;
}

.setting-card {
  min-width: 0;

  border:
    1px solid #dee2e6;

  border-radius: 0.875rem;

  padding: 0.85rem;

  background: #ffffff;
}

.setting-select {
  --background: #ffffff;
  --border-color: #ced4da;
  --border-radius: 0.7rem;
  --highlight-color-focused: #198754;

  --padding-start: 0.8rem;
  --padding-end: 0.8rem;

  width: 100%;
  min-height: 52px;

  font-weight: 700;
}

.setting-helper {
  margin-top: 0.6rem;

  text-align: center;
}

.game-summary {
  display: grid;

  grid-template-columns:
    repeat(4, minmax(0, 1fr));

  width: 100%;

  border:
    1px solid #dee2e6;

  border-radius: 0.875rem;

  overflow: hidden;

  margin-bottom: 1rem;
}

.game-summary > div {
  min-width: 0;

  text-align: center;

  padding:
    0.85rem 0.25rem;
}

.game-summary > div + div {
  border-left:
    1px solid #dee2e6;
}

.game-summary strong,
.game-summary span {
  display: block;
}

.game-summary strong {
  font-size: 1.15rem;
}

.game-summary span {
  margin-top: 0.15rem;

  font-size: 0.72rem;
  color: #6c757d;

  overflow-wrap: anywhere;
}

.setup-guidance {
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.setup-guidance p {
  margin: 0 0 0.75rem;
}

.generate-button {
  --background: #0e4b2e;
  --background-hover: #0b3d26;
  --background-activated: #0b3d26;
  --color: #ffffff;
  --border-radius: 0.75rem;

  min-height: 56px;
  margin: 0;

  font-size: 1.05rem;
  font-weight: 700;

  text-transform: none;
}

.secondary-actions {
  display: grid;

  grid-template-columns:
    repeat(2, minmax(0, 1fr));

  gap: 0.75rem;

  margin-top: 0.75rem;
}

.secondary-action {
  --border-radius: 0.75rem;

  min-height: 50px;
  margin: 0;

  font-weight: 600;
  text-transform: none;
}

.secondary-action:not([color="danger"]) {
  --border-color: #198754;
  --color: #146c43;
}

/* =========================================================
   ASSIGNMENT CONTROLS
========================================================= */

.assignments-section {
  width: 100%;
  min-width: 0;

  margin-top: 1.75rem;
}

.assignments-heading {
  margin-bottom: 1rem;
}

.assignment-title-row {
  display: flex;
  align-items: flex-end;

  gap: 0.6rem;

  min-width: 0;
}

.assignments-title {
  min-width: 0;
  margin: 0;

  font-size: clamp(
    1.4rem,
    4vw,
    2rem
  );

  font-weight: 700;

  overflow-wrap: anywhere;
}

.round-count-text {
  flex-shrink: 0;

  padding-bottom: 0.15rem;

  font-size: 0.9rem;
  color: #6c757d;
}

.assignment-controls-card {
  width: 100%;

  margin:
    0 0 1rem 0;

  border-radius: 1rem;

  box-shadow:
    0 2px 10px
    rgba(0, 0, 0, 0.06);
}

.assignment-controls-content {
  display: grid;

  grid-template-columns:
    minmax(0, 1fr)
    minmax(220px, 0.75fr);

  align-items: end;

  gap: 1rem;

  padding: 1rem;
}

.view-control,
.number-control-copy {
  min-width: 0;
}

.control-label {
  margin-bottom: 0.4rem;

  font-size: 0.78rem;
  font-weight: 700;

  letter-spacing: 0.04em;
  text-transform: uppercase;

  color: #495057;
}

.control-help {
  font-size: 0.82rem;
  line-height: 1.35;

  color: #6c757d;
}

.view-segment {
  --background: #eef2ef;

  width: 100%;
  min-height: 48px;
}

.view-segment ion-segment-button {
  --color: #495057;
  --color-checked: #ffffff;
  --indicator-color: #0e4b2e;

  min-width: 0;
  min-height: 48px;

  font-weight: 700;
}

.view-segment ion-icon {
  margin-right: 0.35rem;

  font-size: 18px;
}

.number-control {
  min-height: 56px;

  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 1rem;

  padding:
    0.5rem 0.25rem;
}

.number-control ion-toggle {
  --track-background-checked: #a8c735;
  --handle-background-checked: #0e4b2e;

  flex-shrink: 0;
}

/* =========================================================
   EMPTY STATE
========================================================= */

.empty-assignments {
  width: 100%;
  margin: 0;

  border:
    2px dashed #ced4da;

  border-radius: 1rem;

  box-shadow: none;

  background: #ffffff;
}

.empty-content {
  padding:
    2.5rem 1.25rem;

  text-align: center;
}

.empty-icon {
  width: 60px;
  height: 60px;

  display: inline-flex;
  align-items: center;
  justify-content: center;

  margin-bottom: 0.8rem;

  border-radius: 50%;

  background: #e9f7ef;
  color: #0e4b2e;
}

.empty-icon ion-icon {
  font-size: 30px;
}

.empty-content h3 {
  margin:
    0 0 0.5rem;

  font-size: 1.2rem;
  font-weight: 700;
}

.empty-content p {
  max-width: 520px;

  margin: 0 auto;

  color: #6c757d;
  line-height: 1.5;
}

/* =========================================================
   ROUND CARDS
========================================================= */

.rounds-list {
  display: grid;

  gap: 1rem;

  width: 100%;
  min-width: 0;
}

.round-card {
  width: 100%;
  min-width: 0;

  margin: 0;

  border-radius: 1rem;

  overflow: hidden;

  background: #ffffff;

  box-shadow:
    0 3px 14px
    rgba(0, 0, 0, 0.07);
}

.round-card-completed {
  background: #fafafa;
}

.round-card-header {
  min-height: 76px;

  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 1rem;

  min-width: 0;

  padding:
    1rem 1.1rem;

  border-bottom:
    1px solid #e9ecef;

  background: #f8faf9;
}

.round-card-completed
.round-card-header {
  background: #f1f3f2;
}

.round-heading {
  min-width: 0;
}

.round-label {
  font-size: 0.68rem;
  font-weight: 700;

  letter-spacing: 0.1em;

  color: #6c757d;
}

.round-title {
  margin:
    0.1rem 0 0;

  font-size: 1.3rem;
  font-weight: 700;
}

.round-actions {
  display: flex;
  align-items: center;

  gap: 0.65rem;

  flex-shrink: 0;
}

.round-status {
  display: inline-flex;
  align-items: center;

  min-height: 32px;

  border-radius: 999px;

  padding:
    0.35rem 0.7rem;

  font-size: 0.76rem;
  font-weight: 700;

  white-space: nowrap;
}

.round-status-open {
  background: #e9f7ef;
  color: #146c43;
}

.round-status-closed {
  background: #e9ecef;
  color: #495057;
}

.round-action-button {
  --border-radius: 0.65rem;

  min-height: 44px;
  margin: 0;

  font-weight: 600;
  text-transform: none;
}

.round-content {
  min-width: 0;

  padding: 1rem;
}

.closed-round-summary {
  min-height: 68px;

  display: flex;
  align-items: center;

  gap: 0.6rem;

  padding: 1rem;

  color: #6c757d;

  font-size: 0.9rem;
  line-height: 1.4;
}

.closed-round-summary ion-icon {
  flex-shrink: 0;

  font-size: 22px;

  color: #198754;
}

/* =========================================================
   COURTS
========================================================= */

.courts-grid {
  display: grid;

  grid-template-columns:
    repeat(2, minmax(0, 1fr));

  gap: 1rem;

  min-width: 0;
}

.court-card {
  min-width: 0;

  overflow: hidden;

  border:
    1px solid #dfe6e2;

  border-radius: 0.9rem;

  background: #ffffff;
}

.court-card-header {
  min-height: 54px;

  display: flex;
  align-items: center;

  gap: 0.6rem;

  min-width: 0;

  padding:
    0.75rem 0.9rem;

  border-bottom:
    1px solid #d1e7dd;

  background: #edf8f1;
}

.court-heading-icon {
  width: 32px;
  height: 32px;

  display: inline-flex;
  align-items: center;
  justify-content: center;

  flex: 0 0 32px;

  border-radius: 50%;

  background: #d9efdf;
  color: #0e4b2e;
}

.court-heading-icon ion-icon {
  font-size: 18px;
}

.court-title {
  min-width: 0;
  margin: 0;

  font-size: 1rem;
  font-weight: 700;

  color: #146c43;
}

/* =========================================================
   LIST VIEW
========================================================= */

.court-players {
  min-width: 0;

  padding: 0.4rem;
}

.player-row {
  width: 100%;
  min-width: 0;
  min-height: 52px;

  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 0.5rem;

  padding:
    0.65rem 0.7rem;

  border: 0;
  border-radius: 0.6rem;

  background: transparent;
  color: #212529;

  font-family: inherit;
  font-size: 1rem;

  text-align: left;
}

.player-row + .player-row {
  border-top:
    1px solid #f1f3f5;
}

.player-row:disabled {
  opacity: 1;

  color: #212529;
}

.player-row-substitutable {
  cursor: pointer;
}

.player-row-substitutable:hover,
.player-row-substitutable:focus-visible {
  background: #f0f8f4;
}

.player-name {
  min-width: 0;

  display: flex;
  align-items: center;

  font-weight: 600;
}

.player-name-text,
.sit-out-player-name,
.sub-player-option-name-text {
  min-width: 0;
  flex-direction: row;
  flex-wrap: nowrap;
  overflow-wrap: anywhere;
  word-break: normal;
}

.vs-player-name {
  min-width: 0;

  white-space: normal;
  overflow-wrap: normal;
  word-break: normal;
}

.player-number {
  min-width: 30px;
  width: 30px;
  height: 30px;

  display: inline-flex;
  align-items: center;
  justify-content: center;

  flex: 0 0 30px;
  white-space: nowrap;

  margin-right: 0.45rem;

  border-radius: 50%;

  background: #f1f3f5;
  color: #495057;

  font-size: 0.8rem;
  font-weight: 700;
}

.swap-indicator {
  flex-shrink: 0;

  margin-left: 0.25rem;

  font-size: 20px;

  color: #198754;
}

/* =========================================================
   VS VIEW
========================================================= */

.vs-matchup {
  display: grid;

  grid-template-columns:
    minmax(0, 1fr)
    auto
    minmax(0, 1fr);

  align-items: stretch;

  gap: 0.75rem;

  min-width: 0;

  padding: 0.75rem;
}

.vs-team {
  display: flex;
  flex-direction: column;

  min-width: 0;

  gap: 0.4rem;
}

.vs-team-label {
  margin-bottom: 0.1rem;

  text-align: center;

  font-size: 0.72rem;
  font-weight: 700;

  letter-spacing: 0.06em;
  text-transform: uppercase;

  color: #6c757d;
}

.vs-player {
  width: 100%;
  min-width: 0;
  min-height: 52px;

  display: flex;
  align-items: center;

  gap: 0.45rem;

  padding:
    0.65rem 0.7rem;

  border:
    1px solid #dee2e6;

  border-radius: 0.65rem;

  background: #ffffff;
  color: #212529;

  font-family: inherit;
  font-size: 1rem;
  font-weight: 600;

  text-align: left;
}

.vs-player:not(:disabled):hover,
.vs-player:not(:disabled):focus-visible {
  border-color: #198754;

  background: #f0f8f4;
}

.vs-player:disabled {
  opacity: 1;
}

.vs-divider {
  align-self: center;

  width: 42px;
  height: 42px;

  display: flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  border-radius: 50%;

  background: #e9f7ef;
  color: #146c43;

  font-size: 0.8rem;
  font-weight: 800;
}

/* =========================================================
   SIT OUT / IDLE
========================================================= */

.idle-courts {
  display: flex;
  align-items: center;

  gap: 0.55rem;

  margin-top: 1rem;

  padding:
    0.8rem 1rem;

  border:
    1px solid #dee2e6;

  border-radius: 0.75rem;

  background: #f8f9fa;

  color: #495057;

  line-height: 1.4;
}

.idle-courts ion-icon {
  flex-shrink: 0;

  font-size: 20px;

  color: #6c757d;
}

.sit-out-card {
  margin-top: 1rem;
  margin-bottom: 1rem;

  padding: 1rem;

  border:
    1px solid #ffe69c;

  border-radius: 0.875rem;

  background: #fff8e1;
}

.sit-out-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 1rem;

  margin-bottom: 0.75rem;
}

.sit-out-label {
  font-size: 0.68rem;
  font-weight: 700;

  letter-spacing: 0.09em;

  color: #997404;
}

.sit-out-title {
  margin: 0;

  font-size: 1.08rem;
  font-weight: 700;

  color: #664d03;
}

.sit-out-count {
  min-width: 34px;
  width: 34px;
  height: 34px;

  display: inline-flex;
  align-items: center;
  justify-content: center;

  flex: 0 0 34px;

  border-radius: 50%;

  background: #ffc107;
  color: #212529;

  font-weight: 700;
}

.sit-out-players {
  display: flex;
  flex-wrap: wrap;

  gap: 0.5rem;

  min-width: 0;
}

.sit-out-player {
  min-width: 0;
  min-height: 44px;
  max-width: 100%;

  display: inline-flex;
  align-items: center;

  padding:
    0.45rem 0.7rem;

  border:
    1px solid #ffe69c;

  border-radius: 999px;

  background: #ffffff;

  font-weight: 600;
}

.sit-out-player-number {
  flex-shrink: 0;

  margin-right: 0.35rem;

  font-size: 0.8rem;

  color: #997404;
}

.sit-out-help {
  display: flex;
  align-items: flex-start;

  gap: 0.45rem;

  margin-top: 0.8rem;

  color: #664d03;

  font-size: 0.9rem;
  line-height: 1.45;
}

.sit-out-help ion-icon {
  flex-shrink: 0;

  margin-top: 0.05rem;

  font-size: 18px;
}

/* =========================================================
   SWAP PLAYERS MODAL
========================================================= */

.substitution-modal {
  --width: min(
    92vw,
    480px
  );

  --height: 70vh;
  --max-height: 700px;

  --border-radius: 1rem;

  --box-shadow:
    0 12px 40px
    rgba(0, 0, 0, 0.22);
}

.substitution-content {
  --background: #ffffff;
}

.sub-modal-shell {
  width: 100%;
  min-width: 0;

  padding:
    1.25rem
    1.25rem
    calc(
      1.25rem +
      env(safe-area-inset-bottom)
    );
}

.sub-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;

  gap: 1rem;

  min-width: 0;

  flex-shrink: 0;
  padding: max(1rem, env(safe-area-inset-top)) 1.25rem 1rem;
  background: white;

  border-bottom:
    1px solid #e9ecef;
}

.sub-modal-heading-copy {
  min-width: 0;
}

.sub-modal-eyebrow {
  font-size: 0.68rem;
  font-weight: 700;

  letter-spacing: 0.1em;

  color: #198754;
}

.sub-modal-title {
  margin:
    0.1rem 0 0;

  font-size: 1.4rem;
  font-weight: 700;
}

.sub-modal-close {
  --padding-start: 0;
  --padding-end: 0;

  width: 44px;
  height: 44px;

  flex: 0 0 44px;

  margin: 0;
}

.sub-modal-close ion-icon {
  font-size: 24px;
}

.sub-current-player {
  min-width: 0;

  margin-top: 1rem;

  padding: 1rem;

  border:
    1px solid #e9ecef;

  border-radius: 0.875rem;

  background: #f8f9fa;
}

.sub-current-player-name {
  font-size: 1.15rem;
  font-weight: 700;

  overflow-wrap: anywhere;
}

.sub-instruction {
  margin-top: 1.25rem;
  margin-bottom: 0.65rem;

  font-weight: 600;
  line-height: 1.4;
}

.sub-player-list {
  display: grid;

  gap: 0.6rem;

  min-width: 0;
}

.sub-player-option {
  width: 100%;
  min-width: 0;
  min-height: 58px;

  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 1rem;

  padding:
    0.7rem 0.85rem;

  border:
    1px solid #ced4da;

  border-radius: 0.75rem;

  background: #ffffff;
  color: #212529;

  font-family: inherit;

  text-align: left;
}

.sub-player-option:hover,
.sub-player-option:focus-visible {
  border-color: #198754;

  background: #f0f8f4;
}

.sub-player-option-name {
  min-width: 0;

  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;

  font-size: 1rem;
  font-weight: 600;
}

.sub-player-action {
  display: inline-flex;
  align-items: center;

  gap: 0.25rem;

  flex-shrink: 0;

  white-space: nowrap;

  color: #198754;

  font-size: 0.9rem;
  font-weight: 700;
}

.sub-player-action ion-icon {
  font-size: 18px;
}

.sub-modal-note {
  display: flex;
  align-items: flex-start;

  gap: 0.5rem;

  margin-top: 1rem;

  padding: 0.8rem;

  border-radius: 0.65rem;

  background: #fff8e1;

  color: #664d03;

  font-size: 0.88rem;
  line-height: 1.4;
}

.sub-modal-note ion-icon {
  flex-shrink: 0;

  margin-top: 0.05rem;

  font-size: 19px;
}

.sub-cancel-button {
  --border-radius: 0.75rem;

  min-height: 50px;

  margin:
    1rem 0 0;

  font-weight: 600;
  text-transform: none;
}

/* =========================================================
   ACCESSIBILITY
========================================================= */

button,
select,
textarea,
input {
  font-family: inherit;
}

button {
  -webkit-tap-highlight-color:
    transparent;
}

button:focus-visible,
select:focus-visible,
textarea:focus-visible,
input:focus-visible {
  outline:
    3px solid
    rgba(25, 135, 84, 0.32);

  outline-offset: 2px;
}

.player-row:focus-visible,
.vs-player:focus-visible,
.sub-player-option:focus-visible {
  outline:
    3px solid
    rgba(25, 135, 84, 0.32);

  outline-offset: 2px;
}

.player-row,
.vs-player {
  line-height: 1.3;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;

    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;

    transition-duration: 0.01ms !important;
  }
}

/* =========================================================
   LARGE TABLETS / DESKTOP
========================================================= */

@media (min-width: 1100px) {
  .setup-card-content {
    padding: 1.75rem;
  }

  .round-content {
    padding: 1.25rem;
  }

  .courts-grid {
    gap: 1.25rem;
  }
}

/* =========================================================
   TABLET
========================================================= */

@media (max-width: 900px) {
  .assignment-controls-content {
    grid-template-columns:
      minmax(0, 1fr)
      minmax(190px, 0.65fr);
  }

  .courts-grid {
    gap: 0.85rem;
  }
}

@media (max-width: 767.98px) {
  .courts-grid {
    grid-template-columns: 1fr;
  }

  .assignment-controls-content {
    grid-template-columns: 1fr;
  }

  .number-control {
    border-top:
      1px solid #e9ecef;

    padding-top: 1rem;
  }
}

/* =========================================================
   MOBILE
========================================================= */

@media (max-width: 575.98px) {
  .page-heading {
    margin-bottom: 1rem !important;
  }

  .page-title {
    font-size: 1.65rem;
  }

  .page-subtitle {
    font-size: 0.95rem;
  }

  .setup-card,
  .assignment-controls-card,
  .round-card,
  .empty-assignments {
    border-radius: 0.875rem;
  }

  .setup-card-content {
    padding: 1rem;
  }

  .setup-heading {
    align-items: flex-start;

    margin-bottom: 1.25rem;
  }

  .setup-icon {
    width: 42px;
    height: 42px;

    flex-basis: 42px;
  }

  .roster-heading {
    align-items: flex-start;

    gap: 0.75rem;
  }

  .roster-heading-actions {
  align-items: flex-end;
  flex-direction: column;

  gap: 0;
}

.clear-roster-button {
  min-height: 40px;
}

  .player-count {
    font-size: 0.9rem;
  }

  .roster-textarea {
    font-size: 1rem;
  }

  .settings-grid {
    gap: 0.65rem;
  }

  .setting-card {
    padding: 0.65rem;
  }

  .setting-helper {
    font-size: 0.72rem !important;
  }

  .game-summary strong {
    font-size: 1rem;
  }

  .game-summary span {
    font-size: 0.66rem;
  }

  .game-summary > div {
    padding:
      0.75rem 0.15rem;
  }

  .generate-button {
    min-height: 58px;

    font-size: 1rem;
  }

  .secondary-actions {
    grid-template-columns: 1fr;
  }

  .assignment-title-row {
    flex-direction: column;
    align-items: flex-start;

    gap: 0.15rem;
  }

  .assignments-title {
    font-size: 1.55rem;
  }

  .round-count-text {
    padding-bottom: 0;
  }

  .assignment-controls-content {
    padding: 0.85rem;
  }

  .view-segment ion-segment-button {
    min-height: 50px;
  }

  .number-control {
    min-height: 62px;

    padding:
      1rem 0 0.35rem;
  }

  .round-card-header {
    flex-direction: column;
    align-items: stretch;

    gap: 0.75rem;

    padding: 1rem;
  }

  .round-actions {
    width: 100%;

    justify-content:
      space-between;
  }

  .round-title {
    font-size: 1.35rem;
  }

  .round-status {
    min-height: 34px;

    font-size: 0.8rem;

    padding:
      0.4rem 0.7rem;
  }

  .round-action-button {
    min-height: 48px;
  }

  .round-content {
    padding: 0.75rem;
  }

  .court-card-header {
    padding: 0.85rem;
  }

  .court-title {
    font-size: 1.08rem;
  }

  .court-players {
    padding: 0.35rem;
  }

  .player-row {
    min-height: 58px;

    padding: 0.75rem;

    font-size: 1.08rem;
  }

  .vs-matchup {
    gap: 0.4rem;

    padding: 0.6rem;
  }

  .vs-divider {
    width: 34px;
    height: 34px;

    font-size: 0.7rem;
  }

  .vs-player {
    min-height: 58px;

    padding:
      0.6rem 0.5rem;

    font-size: 1rem;
  }

  .player-number {
    min-width: 30px;
    width: 30px;
    height: 30px;

    font-size: 0.82rem;
  }

  .sit-out-card {
    padding: 0.9rem;
  }

  .sit-out-title {
    font-size: 1.15rem;
  }

  .sit-out-help {
    font-size: 0.95rem;
  }

  .substitution-modal {
  --width: 100%;
  --height: 72vh;
  --max-height: 72vh;

  --border-radius:
    1rem 1rem 0 0;

  align-items: flex-end;
}

  .sub-modal-shell {
    padding:
      1.1rem
      1rem
      calc(
        1rem +
        env(safe-area-inset-bottom)
      );
  }

  .sub-player-option {
    min-height: 60px;
  }

  .sub-player-option-name {
    font-size: 1.05rem;
  }
}

/* =========================================================
   EXTRA-NARROW PHONES
========================================================= */

@media (max-width: 390px) {
  .settings-grid {
    grid-template-columns: 1fr;
  }

  .game-summary {
    grid-template-columns:
      repeat(2, minmax(0, 1fr));
  }

  .game-summary > div + div {
    border-left: 0;
  }

  .game-summary > div:nth-child(even) {
    border-left:
      1px solid #dee2e6;
  }

  .game-summary > div:nth-child(n + 3) {
    border-top:
      1px solid #dee2e6;
  }

  .round-actions {
    align-items: stretch;

    flex-direction: column;
  }

  .round-status {
    align-self: flex-start;
  }

  .round-action-button {
    width: 100%;
  }

  .vs-matchup {
    grid-template-columns: 1fr;

    gap: 0.55rem;
  }

  .vs-divider {
    width: auto;
    height: 30px;

    align-self: center;

    padding:
      0 0.75rem;

    border-radius: 999px;
  }

  .vs-team-label {
    text-align: left;
  }

  .vs-player {
    min-height: 56px;
  }

  .sub-player-option {
    align-items: flex-start;
  }
}

/* =========================================================
   SETTINGS MODAL (MOBILE ONLY)
========================================================= */

.settings-modal {
  --width: 100%;
  --height: auto;

  --border-radius:
    1rem 1rem 0 0;

  --box-shadow:
    0 12px 40px
    rgba(0, 0, 0, 0.22);

  align-items: flex-end;
}

.settings-modal::part(content) {
  border-radius:
    1rem 1rem 0 0;
}

.settings-content {
  display: block;

  max-height: 85vh;
  overflow-y: auto;

  background: #f5f5f5;
}

.settings-modal-shell {
  width: 100%;
  min-width: 0;

  padding:
    1.25rem
    1.25rem
    calc(
      1.25rem +
      env(safe-area-inset-bottom)
    );
}

.settings-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;

  gap: 1rem;

  min-width: 0;

  padding-bottom: 1rem;

  border-bottom:
    1px solid #e9ecef;
}

.settings-modal-heading-copy {
  min-width: 0;
}

.settings-modal-eyebrow {
  font-size: 0.68rem;
  font-weight: 700;

  letter-spacing: 0.1em;

  color: #198754;
}

.settings-modal-title {
  margin:
    0.1rem 0 0;

  font-size: 1.4rem;
  font-weight: 700;
}

.settings-modal-subtitle {
  margin:
    0.25rem 0 0;

  font-size: 0.9rem;
  line-height: 1.4;

  color: #6c757d;
}

.settings-modal-close {
  --padding-start: 0;
  --padding-end: 0;

  width: 44px;
  height: 44px;

  flex: 0 0 44px;

  margin: 0;
}

.settings-modal-close ion-icon {
  font-size: 24px;
}

.settings-modal-shell .settings-card {
  margin:
    1rem 0 0;

  border-radius: 1rem;

  background: #ffffff;

  box-shadow:
    0 3px 14px
    rgba(0, 0, 0, 0.08);
}

.settings-modal-shell .settings-card-content {
  padding: 1.25rem;
}

.settings-modal-shell .setting-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;

  gap: 1rem;

  margin-bottom: 0.8rem;
}

.settings-modal-shell .setting-copy {
  min-width: 0;
}

.settings-modal-shell .setting-label {
  display: block;

  font-size: 0.9rem;
  font-weight: 700;

  letter-spacing: normal;
  text-transform: none;

  color: #1f2d23;
}

.settings-modal-shell .setting-help {
  margin-top: 0.3rem;

  font-size: 0.9rem;
  line-height: 1.35;

  color: #6c757d;
}

.settings-modal-shell .setting-row-icon {
  font-size: 1.15rem;
  color: #198754;
}

.settings-modal-shell .view-segment {
  --background: #eef2ef;
  --border-radius: 0.75rem;

  width: 100%;
  min-height: 48px;
}

.settings-modal-shell .view-segment ion-segment-button {
  --color: #495057;
  --color-checked: #ffffff;
  --indicator-color: #0e4b2e;

  min-width: 0;
  min-height: 48px;

  font-weight: 700;
}

.settings-modal-shell .view-segment ion-icon {
  margin-right: 0.35rem;

  font-size: 18px;
}

.settings-modal-shell .number-control {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 1rem;

  min-height: auto;
  padding: 0;
}

.settings-modal-shell .number-control ion-toggle {
  --track-background-checked: #a8c735;
  --handle-background-checked: #0e4b2e;

  flex-shrink: 0;
}

.settings-done-button {
  --background: #0e4b2e;
  --background-hover: #0b3d26;
  --background-activated: #0b3d26;
  --color: #ffffff;
  --border-radius: 0.75rem;

  min-height: 56px;

  margin-top: 1.5rem;

  font-size: 1.05rem;
  font-weight: 700;

  text-transform: none;
}

/* =========================================================
   ASSIGNMENT CONTROLS (WEB ONLY)
========================================================= */

.assignment-controls-card {
  width: 100%;

  margin:
    0 0 1rem 0;

  border-radius: 1rem;

  box-shadow:
    0 2px 10px
    rgba(0, 0, 0, 0.06);
}

.assignment-controls-content {
  display: grid;

  grid-template-columns:
    minmax(0, 1fr)
    minmax(220px, 0.75fr);

  align-items: end;

  gap: 1rem;

  padding: 1rem;
}

.view-control,
.number-control-copy {
  min-width: 0;
}

.control-label {
  margin-bottom: 0.4rem;

  font-size: 0.78rem;
  font-weight: 700;

  letter-spacing: 0.04em;
  text-transform: uppercase;

  color: #495057;
}

.control-help {
  font-size: 0.82rem;
  line-height: 1.35;

  color: #6c757d;
}

.view-segment {
  --background: #eef2ef;

  width: 100%;
  min-height: 48px;
}

.view-segment ion-segment-button {
  --color: #495057;
  --color-checked: #ffffff;
  --indicator-color: #0e4b2e;

  min-width: 0;
  min-height: 48px;

  font-weight: 700;
}

.view-segment ion-icon {
  margin-right: 0.35rem;

  font-size: 18px;
}

.number-control {
  min-height: 56px;

  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 1rem;

  padding:
    0.5rem 0.25rem;
}

.number-control ion-toggle {
  --track-background-checked: #a8c735;
  --handle-background-checked: #0e4b2e;

  flex-shrink: 0;
}
  /* =========================================================
   LARGE / DYNAMIC TEXT ACCESSIBILITY
   Preserve the standard layout at normal text sizes.
   Allow content to reflow only when enlarged text needs room.
========================================================= */

@supports (font: -apple-system-body) {
  .home-page {
    font: -apple-system-body;
  }
}

/*
 * Do not clip enlarged text.
 * Fixed-size badges may grow when their content requires it.
 */
.player-count,
.round-status,
.sit-out-count {
  overflow-wrap: normal;
}

.sit-out-count {
  min-width: 34px;
  width: auto;
  height: auto;
  min-height: 34px;
  padding: 0.25rem;
}

/*
 * At accessibility-sized text, allow header rows to wrap
 * instead of overlapping or clipping.
 */
@media (max-width: 575.98px) {
  .roster-heading,
  .sit-out-heading {
    flex-wrap: wrap;
  }

  .roster-heading-copy {
    flex: 1 1 12rem;
  }

  .roster-heading-actions {
    flex: 0 1 auto;
  }

  .player-count {
    white-space: normal;
    text-align: right;
  }

  .sit-out-heading > :first-child {
    flex: 1 1 12rem;
    min-width: 0;
  }
}

/* Grouped swap choices remain readable at larger text sizes. */
.swap-player-group { margin-block: 1rem; min-width: 0; }
.swap-group-title { font-size: 0.9rem; font-weight: 700; color: #495057; }
.swap-player-side { display: block; font-size: 0.85em; font-weight: 400; color: #6c757d; }
.sub-player-option { flex-wrap: wrap; }
.sub-player-option-name { flex: 1 1 10rem; }
.sub-modal-shell { overflow-wrap: anywhere; }

/* Round interaction guidance: presentation only. */
.round-card-header[role="button"] { cursor: pointer; }
.round-card-header[role="button"]:focus-visible,
.swap-hint-dismiss:focus-visible { outline: 3px solid #198754; outline-offset: -3px; }
.round-chevron { flex-shrink: 0; font-size: 1.25rem; color: #0e4b2e; }
.swap-indicator {
  flex: 0 0 0.875rem;
  width: 0.875rem;
  font-size: 0.875rem;
  color: #0e4b2e;
  margin-inline: 0;
}
.vs-player { flex-wrap: wrap; column-gap: 0.35rem; }
.vs-player .player-number { margin-inline-end: 0; }
.vs-player-name { flex: 1 1 auto; overflow-wrap: normal; }
.court-card { container-type: inline-size; }
@container (max-width: 22rem) {
  .vs-matchup { grid-template-columns: minmax(0, 1fr); }
  .vs-divider { width: auto; justify-self: stretch; }
  .vs-team-label { text-align: left; }
}
.complete-round-button {
  --background: #0e4b2e;
  --background-hover: #0b3d26;
  --background-activated: #0b3d26;
  --color: #ffffff;
  --border-radius: 0.75rem;
  min-height: 52px;
  height: auto;
  margin: 1rem 0 0;
  font-size: 1rem;
  font-weight: 700;
  white-space: normal;
  text-transform: none;
}
.complete-round-button::part(native) { padding-block: 0.85rem; }
.swap-coaching-hint {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
  padding: 0.8rem;
  margin-bottom: 1rem;
  border-radius: 0.75rem;
  background: #f0f8f4;
  color: #0e4b2e;
}
.swap-coaching-hint > ion-icon { flex-shrink: 0; font-size: 1.1rem; }
.swap-coaching-hint p { flex: 1 1 12rem; min-width: 0; margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
.swap-hint-dismiss {
  min-width: 44px;
  min-height: 44px;
  padding: 0.5rem 0.75rem;
  border: 1px solid #0e4b2e;
  border-radius: 0.65rem;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
/* Compact stacked matchups retain full-width, accessible player targets. */
.court-card-header { min-height: 44px; padding: 0.5rem 0.875rem; }
.court-heading-icon {
  width: 28px;
  height: 28px;
  flex-basis: 28px;
  border-radius: 0.5rem;
  background: #e6f4ed;
}
.court-heading-icon ion-icon { font-size: 18px; }
.vs-matchup { gap: 0.5rem; padding: 0.625rem 0.75rem; }
.vs-team { gap: 0.25rem; }
.vs-team-label { margin-bottom: 0; }
.vs-player {
  min-height: 44px;
  padding: 0.3125rem 0.5rem;
  border-color: #edf0ee;
  border-radius: 0.45rem;
}
.vs-divider {
  min-height: 0;
  height: 1px;
  padding: 0;
  margin-block: 0.125rem;
  border-radius: 0;
  background: #e1e8e3;
  font-size: 0;
}

/* ============================================================
   RATE APP MODAL
   ============================================================ */
.rate-modal {
  --width: min(360px, 92vw);
  --height: auto;
  --border-radius: 1.25rem;
  --box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
}

.rate-modal::part(content) {
  border-radius: 1.25rem;
  overflow: hidden;
}

.rate-modal-shell {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem 1.5rem 1.5rem;
  text-align: center;
  background: #ffffff;
}

.rate-modal-icon {
  font-size: 2.5rem;
  margin-bottom: 0.75rem;
  line-height: 1;
}

.rate-modal-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: #1f2d23;
  margin: 0 0 0.6rem;
  line-height: 1.25;
}

.rate-modal-body {
  font-size: 0.9rem;
  color: #6c757d;
  line-height: 1.5;
  margin: 0 0 1.25rem;
}

.rate-modal-btn-primary {
  --background: #0e4b2e;
  --background-activated: #083320;
  --border-radius: 0.75rem;
  --color: #ffffff;

  width: 100%;
  font-weight: 700;
  margin-bottom: 0.25rem;
}

.rate-modal-btn-later {
  --color: #495057;
  width: 100%;
  font-weight: 600;
  margin: 0;
}

.rate-modal-btn-decline {
  --color: #adb5bd;
  width: 100%;
  font-size: 0.85rem;
  margin: 0;
}
</style>

<style scoped>
.skill-setup { margin-block: 1.25rem; color: var(--ion-color-dark, #18382c); }
.skill-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; margin-bottom: .75rem; }
.skill-heading h3 { margin: 0; color: var(--ion-color-primary); font-weight: 750; }
.skill-heading > span { font-size: .9em; }
.level-progress { background: var(--ion-color-light); border-radius: 1rem; padding: .3rem .7rem; font-weight: 700; }
.format-help { margin-block: .75rem 1.25rem; }
.format-help summary { min-height: 48px; align-content: center; color: var(--ion-color-primary); font-weight: 700; cursor: pointer; }
.format-help summary:focus-visible { outline: 3px solid var(--ion-color-primary); outline-offset: 3px; }
.today-level-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; padding-block: 1rem; border-top: 1px solid var(--ion-color-light-shade); }
.today-level-name { flex: 1 1 10rem; min-width: 0; overflow-wrap: break-word; font-weight: 700; }
.today-level-name small { display: block; font-size: .85em; font-weight: 600; }
.skill-setup p { margin-block: .75rem; }
</style>

<style scoped>
.home-brand-heading { display: none; }
.setup-heading-text h2 { color: #183c2c; font-size: 1.25rem; font-weight: 700; }
.setup-columns { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; align-items: start; }
.setup-columns > section { min-width: 0; }
@media(min-width: 70rem) { .setup-columns { grid-template-columns: minmax(0,1fr) minmax(0,1fr); } }
.level-editor-header { display:flex; flex-wrap:wrap; gap:.75rem; align-items:center; justify-content:space-between; padding:1rem; padding-bottom:max(1rem,env(safe-area-inset-bottom)); }
.level-editor-header h2 { font-size:1.3rem; margin:0; }
.level-editor-body { padding:1rem; }
.level-bulk-actions { display:flex; flex-wrap:wrap; gap:.5rem; }
.setting-helper,.setup-guidance,.roster-instruction { font-size:1rem; }
</style>

<style scoped>
.refined-format-cards :deep(button) { min-height: 64px; padding: .875rem 1rem; align-items: center; }
.assign-levels-action { width: 100%; }
</style>
