<script setup lang="ts">
/**
 * The words beside a specimen. Wide screens: a museum tag that unfolds on a
 * leader line while the piece is examined. Touch tablets: just the name, under
 * the art.
 *
 * Reads --art-floor from its Specimen.
 */
import type { FieldSlot } from '~/constants/field'
import type { Product } from '~/utils/product'
import { productStatusLabel } from '~/utils/product'

const props = defineProps<{
  product: Product
  index: number
  total: number
  /** Which side of the art it hangs on. */
  side: FieldSlot['tag']
  open: boolean
}>()

const counter = computed(() => `№ ${String(props.index).padStart(2, '0')} / ${String(props.total).padStart(2, '0')}`)
</script>

<template>
  <span class="tag" :class="[`tag--${side}`, { 'tag--open': open }]">
    <span class="tag__leader" aria-hidden="true" />
    <span class="tag__card">
      <span class="tag__no">{{ counter }}</span>
      <span class="tag__name">{{ product.title }}</span>
      <span class="tag__line">{{ product.tagline }}</span>
      <span class="tag__status">{{ productStatusLabel(product.status) }}</span>
    </span>
  </span>
</template>

<style scoped>
.tag {
  position: absolute;
  top: 38%;
  display: flex;
  align-items: flex-start;
  pointer-events: none;
}

.tag--right {
  left: 88%;
}

.tag--left {
  right: 88%;
  flex-direction: row-reverse;
}

.tag__leader {
  width: clamp(40px, 5vw, 88px);
  height: 1px;
  margin-top: 0.6em;
  background: var(--accent);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--dur-panel) var(--ease-out);
}

.tag--left .tag__leader {
  transform-origin: right;
}

.tag__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  width: max-content;
  max-width: 20rem;
  padding: 0 var(--space-3);
  font-size: var(--text-ui);
  letter-spacing: var(--tracking-ui);
  text-transform: uppercase;
  color: var(--text-secondary);
}

.tag--left .tag__card {
  align-items: flex-end;
  text-align: right;
}

.tag__no {
  color: var(--accent);
}

.tag__name {
  font-family: var(--font-display);
  font-size: 2.25rem;
  line-height: 0.9;
  letter-spacing: 0.01em;
  text-transform: none;
  white-space: nowrap;
  color: var(--text-primary);
}

.tag__line {
  text-transform: none;
  letter-spacing: 0;
  font-size: var(--text-small);
}

/* Tag parts unfold on their own beats: number, name, line, status. */
.tag__card > * {
  opacity: 0;
  transform: translateY(6px);
  transition:
    opacity var(--dur-state) var(--ease-out),
    transform var(--dur-state) var(--ease-out);
}

.tag--open .tag__leader {
  transform: scaleX(1);
}

.tag--open .tag__card > * {
  opacity: 1;
  transform: none;
}

.tag--open .tag__card > :nth-child(1) { transition-delay: 120ms; }
.tag--open .tag__card > :nth-child(2) { transition-delay: 170ms; transition-duration: 320ms; }
.tag--open .tag__card > :nth-child(3) { transition-delay: 240ms; }
.tag--open .tag__card > :nth-child(4) { transition-delay: 300ms; transition-duration: 160ms; }

/* Touch tablets: no hover, so the name always hangs under the art. */
@media (hover: none) and (min-width: 768px) {
  .tag:is(.tag--left, .tag--right) {
    inset: calc(var(--art-floor) + var(--space-4)) auto auto 50%;
    transform: translateX(-50%);
  }

  .tag__leader,
  .tag__card > :not(.tag__name) {
    display: none;
  }

  .tag__card {
    padding: 0;
  }

  .tag__card > .tag__name {
    font-size: 1.125rem;
    line-height: 1;
    color: var(--text-secondary);
    opacity: 1;
    transform: none;
  }
}

</style>
