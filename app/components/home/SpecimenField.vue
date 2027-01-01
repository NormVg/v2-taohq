<script setup lang="ts">
/**
 * The home page: a cabinet of dithered specimens floating in the dark.
 *
 * Pointer tracking writes CSS variables straight to the DOM inside a rAF
 * (no Vue reactivity per frame): --px/--py drive parallax on every
 * specimen, and the corner readout shows live cursor coordinates.
 * Examining a specimen (hover or focus) pulls the lavender moon-glow over to it.
 *
 * Phones pin that one screen and show one specimen at a time. Scrolling walks
 * a tall, invisible list of product links behind it; each step develops
 * the next piece (coarse → fine, as on hover), and the plate below describes it.
 */
import { FIELD_SLOTS } from '~/constants/field'
import { SITE } from '~/constants/site'
import type { Product } from '~/utils/product'

const props = defineProps<{ products: Product[] }>()

const list = ref<HTMLElement | null>(null)
const field = ref<HTMLElement | null>(null)
const readout = ref<HTMLElement | null>(null)

const specimens = computed(() =>
  props.products.slice(0, FIELD_SLOTS.length).map((product, i) => ({ product, slot: FIELD_SLOTS[i]! })),
)

const examinedPath = ref<string | null>(null)

const { active, goTo } = useScrollPages(list)
const centred = computed(() => specimens.value[active.value])
const names = computed(() => specimens.value.map(({ product }) => product.title))

let frame = 0
let pointer = { x: 0.5, y: 0.5 }

function paint() {
  const el = field.value
  if (!el) return
  el.style.setProperty('--px', (pointer.x * 2 - 1).toFixed(3))
  el.style.setProperty('--py', (pointer.y * 2 - 1).toFixed(3))
  if (readout.value) {
    readout.value.textContent = `X ${pointer.x.toFixed(2)} · Y ${pointer.y.toFixed(2)}`
  }
}

function onPointerMove(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  const rect = field.value!.getBoundingClientRect()
  pointer = { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(paint)
}

/** Measured rather than read from the slot, so the glow lands right in every layout. */
function moveGlowTo(specimen: HTMLElement) {
  const el = field.value
  if (!el) return
  const room = el.getBoundingClientRect()
  const piece = specimen.getBoundingClientRect()
  el.style.setProperty('--glow-x', `${((piece.left + piece.width / 2 - room.left) / room.width) * 100}%`)
  el.style.setProperty('--glow-y', `${((piece.top + piece.height / 2 - room.top) / room.height) * 100}%`)
}

function examine(path: string, specimen: HTMLElement) {
  examinedPath.value = path
  moveGlowTo(specimen)
}

/** Without inline values the glow drifts back to where the stylesheet rests it. */
function release() {
  examinedPath.value = null
  field.value?.style.removeProperty('--glow-x')
  field.value?.style.removeProperty('--glow-y')
}

onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <section
    ref="field"
    v-reveal
    class="field"
    :class="{ 'field--examining': examinedPath, 'field--moved': active > 0 }"
    aria-labelledby="field-title"
    @pointermove="onPointerMove"
  >
    <div class="field__screen">
      <div class="field__glow" aria-hidden="true" />
      <div class="field__grain" aria-hidden="true" />

      <div class="field__caption" data-reveal="rise" style="--reveal-delay: 900ms">
        <h1 id="field-title" class="field__title">
          <span class="field__brand">{{ SITE.name }}</span> <span class="field__script">{{ SITE.tagline }}</span>
        </h1>
        <p class="field__sub">Independent software · {{ String(specimens.length).padStart(2, '0') }} products</p>
      </div>

      <span class="field__cue" data-reveal="fade" style="--reveal-delay: 1400ms" aria-hidden="true">Scroll ↓</span>

      <SpecimenStage
        v-if="centred"
        class="field__stage"
        :product="centred.product"
        :active="active"
        :names="names"
        @select="goTo"
      />

      <div class="field__meta" data-reveal="fade" style="--reveal-delay: 1100ms" aria-hidden="true">
        <span class="field__hint">Hover a specimen to examine</span>
        <span ref="readout" class="field__readout">X 0.50 · Y 0.50</span>
      </div>
    </div>

    <ul ref="list" class="field__specimens" role="list" aria-label="Products">
      <Specimen
        v-for="({ product, slot }, i) in specimens"
        :key="product.path"
        :product="product"
        :slot="slot"
        :index="i + 1"
        :total="specimens.length"
        :examined="product.path === examinedPath"
        @examine="examine(product.path, $event)"
        @release="release"
      />
    </ul>
  </section>
</template>

<style scoped>
@property --glow-x { syntax: '<percentage>'; inherits: true; initial-value: 34%; }
@property --glow-y { syntax: '<percentage>'; inherits: true; initial-value: 48%; }
@property --glow-a { syntax: '<number>'; inherits: true; initial-value: 0.14; }

.field {
  position: relative;
  height: 100dvh;
  min-height: 640px;
  overflow: hidden;
  isolation: isolate;
  --glow-x: 34%;
  --glow-y: 48%;
  --glow-a: 0.14;
  background: var(--ink-900);
  transition:
    --glow-x 1200ms var(--ease-out),
    --glow-y 1200ms var(--ease-out),
    --glow-a 700ms var(--ease-out);
}

.field--examining {
  --glow-a: 0.3;
}

/* Wide screens lay everything out on the field itself; phones pin this as one screen. */
.field__screen {
  display: contents;
}

.field__glow {
  position: absolute;
  inset: 0;
  z-index: -3;
  background:
    radial-gradient(circle at var(--glow-x) var(--glow-y), rgb(196 181 227 / var(--glow-a)) 0%, transparent 42%),
    radial-gradient(ellipse at 50% 120%, rgb(196 181 227 / 0.08) 0%, transparent 60%);
}

/* Static film grain: an SVG noise tile, composited once. */
.field__grain {
  position: absolute;
  inset: 0;
  z-index: -1;
  opacity: 0.11;
  mix-blend-mode: overlay;
  pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

.field__specimens {
  position: absolute;
  inset: 0;
}

/* Others recede while one is examined. */
@media (min-width: 768px) {
  .field--examining .field__specimens > :not(.specimen--examined) {
    opacity: 0.22;
  }
}

.field__caption,
.field__meta {
  position: absolute;
  bottom: var(--space-12);
  font-size: var(--text-ui);
  letter-spacing: var(--tracking-ui);
  text-transform: uppercase;
  color: var(--text-muted);
}

.field__caption {
  left: var(--gutter);
  max-width: 24rem;
}

.field__title {
  font-family: var(--font-body);
  font-size: var(--text-ui);
  font-weight: 500;
  line-height: 1.6;
  letter-spacing: var(--tracking-ui);
  color: var(--text-primary);
}

.field__script {
  display: block;
  margin-top: var(--space-1);
  font-family: var(--font-accent);
  font-style: italic;
  /* Stays on one line down to 320px. */
  font-size: clamp(1.5rem, 7.7vw, 1.875rem);
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0;
  text-transform: none;
  color: var(--accent);
}

.field__sub {
  margin-top: var(--space-2);
}

.field__stage {
  display: none;
}

.field__meta {
  right: var(--gutter);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-1);
}

.field__cue {
  position: absolute;
  left: 50%;
  bottom: var(--space-12);
  font-size: var(--text-ui);
  letter-spacing: var(--tracking-ui);
  text-transform: uppercase;
  color: var(--text-muted);
  transform: translateX(-50%);
  animation: cue-bob 2.4s var(--ease-in-out) infinite;
}

@keyframes cue-bob {
  50% { transform: translate(-50%, 4px); }
}

@media (prefers-reduced-motion: reduce) {
  .field__cue {
    animation: none;
  }
}

.field__readout {
  font-variant-numeric: tabular-nums;
  color: var(--accent);
}

@media (hover: none) {
  .field__meta {
    display: none;
  }
}

/*
 * Phones: a pinned screen, top to bottom: tagline, one specimen, its plate, the
 * pager. The list behind it is what scrolls, one stretch per product.
 */
@media (max-width: 767px) {
  .field {
    --screen-h: max(100svh, 520px);
    --plate-h: 8.5rem;
    height: auto;
    min-height: 0;
    overflow: clip;
  }

  .field__screen {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    height: var(--screen-h);
    margin-bottom: calc(var(--screen-h) * -1);
    padding-block: calc(var(--header-h) + var(--space-3)) var(--space-3);
    pointer-events: none;
  }

  .field__glow {
    --glow-x: 50%;
    --glow-y: 42%;
    --glow-a: 0.24;
  }

  .field__meta,
  .field__sub {
    display: none;
  }

  .field__caption {
    position: static;
    max-width: none;
    padding-inline: var(--gutter);
  }

  /* The header's wordmark already says it. */
  .field__brand {
    position: absolute;
    clip-path: inset(50%);
  }

  .field__stage {
    display: flex;
    flex: 1;
    min-height: 0;
  }

  .field__cue {
    bottom: calc(var(--plate-h) + 44px + var(--space-6));
    transition: opacity var(--dur-exit) var(--ease-in);
  }

  .field--moved .field__cue {
    opacity: 0;
  }

  /* The pinned screen shows the art; these stills only carry the links. */
  .field__specimens :deep(.specimen__drift) {
    visibility: hidden;
  }

  /* Half a screen at each end, so every product gets the same stretch of scroll. */
  .field__specimens {
    position: static;
    padding-block: calc(var(--screen-h) / 2);
  }
}
</style>
