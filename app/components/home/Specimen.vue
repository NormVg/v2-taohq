<script setup lang="ts">
/**
 * One product in the cabinet: dithered art floating at its slot, with a
 * museum-style tag on a leader line. Examining it re-develops the art
 * (coarse → fine) and unfolds the tag.
 *
 * On phones each one is a stretch of scroll behind the field's pinned screen,
 * which draws the art and carries the words.
 *
 * Three nested layers keep motions independent:
 *   .specimen        position + cursor parallax (CSS vars from the field)
 *   .specimen__drift idle float (keyframes, per-slot cycle)
 *   .specimen__art   hover scale
 */
import { ART_MANIFEST } from '#shared/constants/art-manifest'
import type { FieldSlot } from '~/constants/field'
import type { Product } from '~/utils/product'
import { productStatusLabel } from '~/utils/product'

const props = defineProps<{
  product: Product
  slot: FieldSlot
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

const number = computed(() => String(props.index).padStart(2, '0'))
const of = computed(() => String(props.total).padStart(2, '0'))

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
    :class="[`specimen--tag-${slot.tag}`, { 'specimen--examined': examined }]"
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

      <span class="specimen__tag">
        <span class="specimen__leader" aria-hidden="true" />
        <span class="specimen__card">
          <span class="specimen__no">№ {{ number }} / {{ of }}</span>
          <span class="specimen__name">{{ product.title }}</span>
          <span class="specimen__line">{{ product.tagline }}</span>
          <span class="specimen__status">{{ productStatusLabel(product.status) }}</span>
        </span>
      </span>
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

/* ── tag ─────────────────────────────────────────────── */
.specimen__tag {
  position: absolute;
  top: 38%;
  display: flex;
  align-items: flex-start;
  pointer-events: none;
}

.specimen--tag-right .specimen__tag {
  left: 88%;
}

.specimen--tag-left .specimen__tag {
  right: 88%;
  flex-direction: row-reverse;
}

.specimen__leader {
  width: clamp(40px, 5vw, 88px);
  height: 1px;
  margin-top: 0.6em;
  background: var(--accent);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform var(--dur-panel) var(--ease-out);
}

.specimen--tag-left .specimen__leader {
  transform-origin: right;
}

.specimen__card {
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

.specimen--tag-left .specimen__card {
  align-items: flex-end;
  text-align: right;
}

.specimen__no {
  color: var(--accent);
}

.specimen__name {
  font-family: var(--font-display);
  font-size: 2.25rem;
  line-height: 0.9;
  letter-spacing: 0.01em;
  text-transform: none;
  white-space: nowrap;
  color: var(--text-primary);
}

.specimen__line {
  text-transform: none;
  letter-spacing: 0;
  font-size: var(--text-small);
}

/* Tag parts unfold on their own beats: number, name, line, status. */
.specimen__card > * {
  opacity: 0;
  transform: translateY(6px);
  transition:
    opacity var(--dur-state) var(--ease-out),
    transform var(--dur-state) var(--ease-out);
}

.specimen--examined .specimen__leader {
  transform: scaleX(1);
}

.specimen--examined .specimen__card > * {
  opacity: 1;
  transform: none;
}

.specimen--examined .specimen__card > :nth-child(1) { transition-delay: 120ms; }
.specimen--examined .specimen__card > :nth-child(2) { transition-delay: 170ms; transition-duration: 320ms; }
.specimen--examined .specimen__card > :nth-child(3) { transition-delay: 240ms; }
.specimen--examined .specimen__card > :nth-child(4) { transition-delay: 300ms; transition-duration: 160ms; }

@keyframes drift {
  from { transform: translateY(-6px) rotate(-0.8deg); }
  to { transform: translateY(8px) rotate(0.8deg); }
}

/* Touch tablets: no hover, so the name always hangs under the art. */
@media (hover: none) and (min-width: 768px) {
  .specimen:is(.specimen--tag-left, .specimen--tag-right) .specimen__tag {
    inset: calc(var(--art-floor) + var(--space-4)) auto auto 50%;
    transform: translateX(-50%);
  }

  .specimen__leader,
  .specimen__card > :not(.specimen__name) {
    display: none;
  }

  .specimen__card {
    padding: 0;
  }

  .specimen__card > .specimen__name {
    font-size: 1.125rem;
    line-height: 1;
    color: var(--text-secondary);
    opacity: 1;
    transform: none;
  }
}

/* Phones: one stretch of scroll per product, behind the pinned screen. */
@media (max-width: 767px) {
  .specimen {
    position: relative;
    left: auto;
    top: auto;
    width: auto;
    height: 45svh;
    transform: none;
  }

  .specimen__link {
    display: grid;
    place-items: center;
    height: 100%;
  }

  .specimen__link:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: calc(var(--space-2) * -1);
  }

  .specimen__drift {
    width: min(70vw, 40svh);
  }

  /* The plate shows these words; here they only name the link for screen readers. */
  .specimen__tag {
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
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
