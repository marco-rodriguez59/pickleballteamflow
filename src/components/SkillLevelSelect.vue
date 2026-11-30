<template>
  <ion-select :value="modelValue || 'unassigned'" :disabled="disabled" :aria-label="`${name}: ${label}`" :label="label" label-placement="stacked" interface="popover" :interface-options="{ cssClass: 'saved-roster-overlay' }" class="skill-level-select" @ionChange="$emit('update:modelValue', $event.detail.value === 'unassigned' ? null : $event.detail.value)">
    <ion-select-option value="unassigned">Unassigned</ion-select-option>
    <ion-select-option value="A">A — Higher level</ion-select-option>
    <ion-select-option value="B">B — Lower level</ion-select-option>
  </ion-select>
</template>
<script setup>
import { IonSelect, IonSelectOption } from '@ionic/vue';
defineProps({ modelValue: { default: null }, name: String, disabled: Boolean, label: { type: String, default: 'Level for today' } });
defineEmits(['update:modelValue']);
</script>
<style>
.skill-level-select { min-height: 44px; min-width: 0; max-width: 100%; --highlight-color-focused: var(--ion-color-primary); }
.skill-level-select::part(text) { white-space: normal; overflow-wrap: break-word; }
.skill-level-badge { display: inline-block; font-size: .8em; border: 1px solid currentColor; border-radius: .35rem; padding: .05em .35em; margin-inline-start: .3em; }
.today-level-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; border-bottom: 1px solid var(--ion-color-light-shade); padding-block: .4rem; }
.today-level-row > span { flex: 1 1 8rem; min-width: 0; overflow-wrap: break-word; }
.today-level-row > .skill-level-select { flex: 1 1 10rem; }

.skill-setup { margin-block: 1rem; }
</style>
