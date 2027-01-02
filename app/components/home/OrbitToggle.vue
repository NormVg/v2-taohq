<script setup lang="ts">
/** Switches the phone home between the orbit and the grid. */
import type { OrbitView } from '~/constants/orbit'

defineProps<{ view: OrbitView }>()
const emit = defineEmits<{ 'update:view': [view: OrbitView] }>()
</script>

<template>
  <div class="views" role="group" aria-label="View">
    <button
      v-sound
      type="button"
      class="views__btn"
      :class="{ 'views__btn--active': view === 'orbit' }"
      :aria-pressed="view === 'orbit'"
      aria-label="Orbit view"
      @click="emit('update:view', 'orbit')"
    >
      <span class="views__face"><AppIcon name="orbit" :size="20" /></span>
    </button>
    <button
      v-sound
      type="button"
      class="views__btn"
      :class="{ 'views__btn--active': view === 'grid' }"
      :aria-pressed="view === 'grid'"
      aria-label="Grid view"
      @click="emit('update:view', 'grid')"
    >
      <span class="views__face"><AppIcon name="grid" :size="20" /></span>
    </button>
  </div>
</template>

<style scoped>
.views {
  display: flex;
  gap: var(--space-2);
}

.views__btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  outline-offset: 4px;
}

.views__face {
  --step: 3px;
  --pixel-shape: polygon(
    0 var(--step), var(--step) var(--step), var(--step) 0,
    calc(100% - var(--step)) 0, calc(100% - var(--step)) var(--step), 100% var(--step),
    100% calc(100% - var(--step)), calc(100% - var(--step)) calc(100% - var(--step)), calc(100% - var(--step)) 100%,
    var(--step) 100%, var(--step) calc(100% - var(--step)), 0 calc(100% - var(--step))
  );
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  clip-path: var(--pixel-shape);
  background: var(--surface-raised);
  color: var(--text-secondary);
  transition:
    background-color var(--dur-hover) var(--ease-out),
    color var(--dur-hover) var(--ease-out),
    transform var(--dur-press) var(--ease-out);
}

.views__btn--active .views__face {
  background: var(--accent);
  color: var(--on-accent);
}

.views__btn:active .views__face {
  transform: scale(0.94);
}

@media (prefers-reduced-motion: reduce) {
  .views__face {
    transition: none;
  }
}
</style>
