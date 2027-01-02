<script setup lang="ts">
/**
 * One product in the cabinet: dithered art floating at its slot, with a
 * museum-style tag on a leader line. Examining it re-develops the art
 * (coarse → fine) and unfolds the tag.
 *
 * Wide screens only; phones get SpecimenOrbit instead.
 *
 * Three nested layers keep motions independent:
 *   .specimen        position + cursor parallax (CSS vars from the field)
 *   .specimen__drift idle float (keyframes, per-slot cycle)
 *   .specimen__art   hover scale
 */
import { ART_MANIFEST } from '#shared/constants/art-manifest'
import type { FieldSlot } from '~/constants/field'
import type { Product } from '~/utils/product'

const props = defineProps<{
  product: Product
  slot: FieldSlot
  /** Catalogue number, from 1. */
  index: number
  total: number
  /** Hovered or focused, on wide screens. */
  examined: boolean
}>()

const emit = defineEmits<{ examine: [specimen: HTMLElement], release: [] }>()

/** Every specimen hangs in the same portrait frame (width / height). */
const FRAME_ASPECT = 4 / 5

/** Shortest gap between two develops, so sweeping the cursor doesn't flicker. */
const DEVELOP_COOLDOWN = 900

const root = ref<HTMLElement | null>(null)
const art = ref<{ develop: () => void } | null>(null)
let lastDevelop = 0

/** Where the drawing ends inside its frame, in %, so the name hangs under the art and not under empty space. */
const artFloor = computed(() => {
  const { width, height, floor } = ART_MANIFEST[props.product.art]
  const drawnHeight = Math.min(1, FRAME_ASPECT * (height / width))
  return ((1 - drawnHeight) / 2 + drawnHeight * floor) * 100
})

function examine() {
  if (!root.value) return
  emit('examine', root.value)
  const now = performance.now()
  if (now - lastDevelop < DEVELOP_COOLDOWN) return
  lastDevelop = now
  art.value?.develop()
}

function onPointerEnter(event: PointerEvent) {
  if (event.pointerType !== 'touch') examine()
}
</script>

<template>
  <li
    ref="root"
    class="specimen"
    :class="{ 'specimen--examined': examined }"
    :style="{
      '--x': `${slot.x}%`,
      '--y': `${slot.y}%`,
      '--size': slot.size,
      '--art-floor': `${artFloor}%`,
      '--depth': slot.depth,
      '--drift': `${slot.drift}s`,
      '--reveal-delay': `${180 + index * 140}ms`,
      '--reveal-duration': `${700 + index * 110}ms`,
    }"
  >
    <NuxtLink
      v-sound="'tick'"
      :to="product.path"
      class="specimen__link"
      data-reveal="tick"
      @pointerenter="onPointerEnter"
      @pointerleave="emit('release')"
      @focus="examine"
      @blur="emit('release')"
    >
      <div class="specimen__drift">
        <DitherImage
          ref="art"
          class="specimen__art"
          :name="product.art"
          :alt="product.artAlt"
          :aspect="String(FRAME_ASPECT)"
          priority
        />
      </div>

      <SpecimenTag
        :product="product"
        :index="index"
        :total="total"
        :side="slot.tag"
        :open="examined"
      />
    </NuxtLink>
  </li>
</template>

<style scoped>
.specimen {
  position: absolute;
  left: var(--x);
  top: var(--y);
  width: var(--size);
  transform: translate(
    calc(-50% + var(--px, 0) * var(--depth) * -28px),
    calc(-50% + var(--py, 0) * var(--depth) * -20px)
  );
  transition:
    transform 900ms var(--ease-out),
    opacity var(--dur-panel) var(--ease-out);
  will-change: transform;
}

.specimen__link {
  position: relative;
  display: block;
  outline: none;
}

.specimen__drift {
  animation: drift var(--drift) var(--ease-in-out) infinite alternate;
}

/* Soft vignette so every piece floats as a specimen, not a rectangle. */
.specimen__art {
  mask-image: radial-gradient(closest-side, #000 72%, transparent 100%);
  -webkit-mask-image: radial-gradient(closest-side, #000 72%, transparent 100%);
  transition: transform var(--dur-panel) var(--ease-spring);
}

.specimen--examined .specimen__art {
  transform: scale(1.06);
}

@keyframes drift {
  from { transform: translateY(-6px) rotate(-0.8deg); }
  to { transform: translateY(8px) rotate(0.8deg); }
}

@media (prefers-reduced-motion: reduce) {
  .specimen__drift {
    animation: none;
  }

  .specimen {
    transition: opacity var(--dur-panel) linear;
  }
}
</style>
