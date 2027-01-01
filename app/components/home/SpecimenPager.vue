<script setup lang="ts">
/** One tick per specimen: shows where you are in the cabinet, and jumps there. */
defineProps<{ names: string[], active: number }>()

const emit = defineEmits<{ select: [index: number] }>()
</script>

<template>
  <div class="pager" role="group" aria-label="Choose a product">
    <button
      v-for="(name, index) in names"
      :key="name"
      type="button"
      class="pager__tick"
      :aria-label="`Show ${name}`"
      :aria-current="index === active || undefined"
      @click="emit('select', index)"
    />
  </div>
</template>

<style scoped>
.pager {
  display: flex;
  gap: var(--space-1);
}

/* A hairline to look at, a full 44px to press. */
.pager__tick {
  position: relative;
  flex: 1;
  height: 44px;
}

.pager__tick::before,
.pager__tick::after {
  content: '';
  position: absolute;
  inset: 50% 0 auto;
  height: 2px;
  background: var(--line-strong);
}

.pager__tick::after {
  background: var(--accent);
  transform: scaleX(0);
  transition: transform var(--dur-exit) var(--ease-in);
}

.pager__tick[aria-current]::after {
  transform: none;
  transition: transform var(--dur-enter-fast) var(--ease-out);
}

@media (prefers-reduced-motion: reduce) {
  .pager__tick::after {
    transition: none;
  }
}
</style>
