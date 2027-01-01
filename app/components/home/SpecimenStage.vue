<script setup lang="ts">
/**
 * The phone's single exhibit: one specimen, its plate, and the pager.
 * The art and the plate both open the product. Expects `--plate-h` from the
 * field, which also uses it to place the scroll cue.
 */
import type { Product } from '~/utils/product'

defineProps<{
  product: Product
  /** Position of this product in `names`. */
  active: number
  names: string[]
}>()

const emit = defineEmits<{ select: [index: number] }>()
</script>

<template>
  <div class="stage">
    <!-- Repeats the field's own link for touch, so it is kept out of the tab order. -->
    <NuxtLink v-sound="'tick'" :to="product.path" class="stage__link" tabindex="-1" aria-hidden="true">
      <!-- Keyed: a new piece is a new image, so it plays its own develop. -->
      <div :key="product.path" class="stage__art">
        <DitherImage :name="product.art" alt="" aspect="4 / 5" priority />
      </div>
    </NuxtLink>

    <div class="stage__plate" aria-live="polite">
      <SpecimenPlate :key="product.path" :product="product" :index="active + 1" :total="names.length" />
    </div>

    <SpecimenPager class="stage__pager" :names="names" :active="active" @select="emit('select', $event)" />
  </div>
</template>

<style scoped>
.stage {
  flex-direction: column;
}

.stage > * {
  pointer-events: auto;
}

.stage__link {
  display: grid;
  place-items: center;
  flex: 1;
  min-height: 0;
  margin-bottom: var(--space-8);
  container-type: size;
}

.stage__art {
  width: min(92cqw, 80cqh);
  animation: stage-float 7s var(--ease-in-out) infinite alternate;
}

/* Fixed height, so nothing jumps between products. */
.stage__plate {
  height: var(--plate-h);
  margin-inline: var(--gutter);
}

.stage__pager {
  margin-inline: var(--gutter);
}

@keyframes stage-float {
  from { transform: translateY(-5px); }
  to { transform: translateY(6px); }
}

@media (prefers-reduced-motion: reduce) {
  .stage__art {
    animation: none;
  }
}
</style>
