<template>
  <div class="saved-skill-control">
    <p class="saved-skill-label">{{ label }}</p>
    <SetupChoiceGroup :model-value="modelValue" :options="options" :label="`${name}: ${label}`" :disabled="disabled" @update:model-value="$emit('update:modelValue', $event)" />
    <p class="saved-skill-key">A = higher level · B = lower level</p>
  </div>
</template>
<script setup>
import SetupChoiceGroup from './SetupChoiceGroup.vue';
defineProps({ modelValue: { default: null }, name: String, disabled: Boolean, label: { type: String, default: 'Default skill level' } });
defineEmits(['update:modelValue']);
const options = [
  { value: null, label: 'Unassigned', accessibleLabel: 'Unassigned — no default skill level' },
  { value: 'A', label: 'A', accessibleLabel: 'A — higher level' },
  { value: 'B', label: 'B', accessibleLabel: 'B — lower level' }
];
</script>
<style scoped>
.saved-skill-control { min-width: 0; max-width: 100%; margin-block: .75rem; }
.saved-skill-label { margin: 0 0 .5rem; font-weight: 700; }
.saved-skill-key { margin: .5rem 0 0; font-size: .9em; }
</style>
<style>
.skill-level-select { min-height: 44px; min-width: 0; max-width: 100%; --highlight-color-focused: var(--ion-color-primary); }
.skill-level-select::part(text) { white-space: normal; overflow-wrap: break-word; }
.skill-level-badge { display: inline-block; font-size: .8em; border: 1px solid currentColor; border-radius: .35rem; padding: .05em .35em; margin-inline-start: .3em; }
.today-level-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; border-bottom: 1px solid var(--ion-color-light-shade); padding-block: .4rem; }
.today-level-row > span { flex: 1 1 8rem; min-width: 0; overflow-wrap: break-word; }
.today-level-row > .skill-level-select { flex: 1 1 10rem; }

.skill-setup { margin-block: 1rem; }
</style>
