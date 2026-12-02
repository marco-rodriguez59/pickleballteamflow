<template>
  <div class="choice-group" :class="{ cards }" role="radiogroup" :aria-label="label">
    <button v-for="(option, index) in options" :key="option.value" type="button" role="radio"
      :aria-checked="modelValue === option.value" :aria-label="option.accessibleLabel || option.label"
      :disabled="disabled" :tabindex="modelValue === option.value || (!options.some(item => item.value === modelValue) && index === 0) ? 0 : -1"
      @click="$emit('update:modelValue', option.value)" @keydown="navigate($event, index)">
      <span v-if="cards" class="choice-check" aria-hidden="true">{{ modelValue === option.value ? '✓' : '' }}</span>
      <span><strong>{{ option.label }}</strong><small v-if="option.description">{{ option.description }}</small></span>
      <span v-if="!cards" class="choice-tick" aria-hidden="true">{{ modelValue === option.value ? '✓' : '' }}</span>
    </button>
  </div>
</template>
<script setup>
const props = defineProps({ modelValue: { default: null }, options: { type: Array, required: true }, label: String, disabled: Boolean, cards: Boolean });
const emit = defineEmits(['update:modelValue']);
function navigate(event, index) {
  if (props.disabled || !['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const length = props.options.length;
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 :
    (index + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1) + length) % length;
  emit('update:modelValue', props.options[next].value);
  event.currentTarget.parentElement.querySelectorAll('button')[next].focus();
}
</script>
<style scoped>
.choice-group { display: flex; gap: .625rem; min-width: 0; flex-wrap: wrap; }
.choice-group.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); }
button { font: inherit; display: flex; align-items: center; justify-content: center; gap: .5rem; min-width: 4rem; min-height: 52px; padding: .625rem .875rem; border: 2px solid var(--ion-color-primary, #0d5132); border-radius: .75rem; background: white; color: var(--ion-color-primary, #0d5132); cursor: pointer; }
button:focus-visible { outline: 3px solid var(--ion-color-primary, #0d5132); outline-offset: 4px; }
button:not(:disabled):hover { background: var(--ion-color-light, #f4f5f8); }
button[aria-checked=true], button[aria-checked=true]:hover { background: var(--ion-color-primary, #0d5132); color: var(--ion-color-primary-contrast, white); }
button:disabled { cursor: default; border-style: dashed; }
button strong { display: block; font-weight: 750; line-height: 1.3; }
button small { display: block; font-size: .9em; line-height: 1.45; margin-top: .4rem; }
.cards button { justify-content: flex-start; align-items: flex-start; text-align: start; padding: 1rem; min-height: 112px; }
.cards button[aria-checked=true] { background: color-mix(in srgb, var(--ion-color-primary, #0d5132) 8%, white); color: var(--ion-color-primary, #0d5132); box-shadow: inset 0 0 0 1px var(--ion-color-primary, #0d5132); }
.choice-check { width: 1.4rem; height: 1.4rem; flex: 0 0 1.4rem; display: grid; place-items: center; border: 2px solid currentColor; border-radius: 50%; font-size: .85rem; margin-top: .1rem; }
[aria-checked=true] .choice-check { background: var(--ion-color-primary, #0d5132); color: var(--ion-color-primary-contrast, white); border-color: var(--ion-color-primary, #0d5132); }
.choice-tick { min-width: 1em; }
</style>
