<script setup lang="ts">
/**
 * The museum plate for the specimen in the middle of the row on phones, where
 * there is no room for a tag beside the art. The whole plate opens the product.
 * Parts arrive on their own beats: rule, number, name, line, then the arrow.
 */
import type { Product } from '~/utils/product'

const props = defineProps<{
  product: Product
  index: number
  total: number
}>()

const number = computed(() => String(props.index).padStart(2, '0'))
const of = computed(() => String(props.total).padStart(2, '0'))
</script>

<template>
  <NuxtLink v-sound="'tick'" :to="product.path" class="plate">
    <span class="plate__rule" aria-hidden="true" />
    <span class="plate__head">
      <span class="plate__no">№ {{ number }} / {{ of }}</span>
      <ProductStatus :status="product.status" />
    </span>
    <span class="plate__name">{{ product.title }}</span>
    <span class="plate__line">{{ product.tagline }}</span>
    <span class="plate__open">Open <span class="plate__arrow" aria-hidden="true">→</span></span>
  </NuxtLink>
</template>

<style scoped>
.plate {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: var(--space-1) var(--space-4);
  padding-top: var(--space-3);
  transition: transform var(--dur-press) var(--ease-out);
}

.plate:active {
  transform: scale(0.98);
}

.plate__rule {
  position: absolute;
  inset: 0 0 auto;
  height: 1px;
  background: var(--accent);
  transform-origin: left;
  animation: plate-rule 480ms var(--ease-out) backwards;
}

.plate__head {
  grid-column: 1 / -1;
  display: flex;
  justify-content: space-between;
  font-size: var(--text-ui);
  letter-spacing: var(--tracking-ui);
  text-transform: uppercase;
  animation: plate-part 180ms 60ms var(--ease-out) backwards;
}

.plate__no {
  color: var(--accent);
}

.plate__name {
  grid-column: 1 / -1;
  font-family: var(--font-display);
  font-size: var(--text-h1);
  line-height: var(--leading-tight);
  color: var(--text-primary);
  animation: plate-part 300ms 90ms var(--ease-out) backwards;
}

.plate__line {
  font-size: var(--text-small);
  line-height: 1.5;
  color: var(--text-secondary);
  animation: plate-part 240ms 140ms var(--ease-out) backwards;
}

.plate__open {
  font-size: var(--text-ui);
  line-height: 1.75;
  letter-spacing: var(--tracking-ui);
  text-transform: uppercase;
  color: var(--accent);
  animation: plate-part 200ms 200ms var(--ease-out) backwards;
}

.plate__arrow {
  display: inline-block;
  animation: plate-arrow 420ms 220ms var(--ease-spring) backwards;
}

@keyframes plate-rule {
  from { transform: scaleX(0); }
}

@keyframes plate-part {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

@keyframes plate-arrow {
  from { transform: translateX(-10px); }
}

@media (prefers-reduced-motion: reduce) {
  .plate,
  .plate * {
    animation: none;
    transition: none;
  }
}
</style>
