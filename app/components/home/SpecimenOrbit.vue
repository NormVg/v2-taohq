<script setup lang="ts">
/**
 * The phone home: products orbit a dithered moon, or settle into a grid.
 * Drag to spin; the orbit snaps to the nearest product. Tap the front product
 * to open it, or tap one behind to bring it forward.
 */
import logoUrl from '~/assets/logo.svg?url'
import { DEFAULT_ORBIT_SPEC, ORBIT_SPECS } from '~/constants/orbit'
import { SITE } from '~/constants/site'
import type { OrbitItemHandle } from '~/types/orbit'
import { orderProducts } from '~/utils/field'
import type { Product } from '~/utils/product'

const props = defineProps<{ products: Product[] }>()

const ordered = computed(() => orderProducts(props.products))
const stage = ref<HTMLElement | null>(null)
const tagline = ref<HTMLElement | null>(null)
const moon = ref<HTMLElement | null>(null)
const core = ref<HTMLElement | null>(null)
const itemRefs = ref<OrbitItemHandle[]>([])

const {
  view,
  ready,
  barHidden,
  hint,
  hintText,
  setView,
  onPointerDown,
  onItemClick,
  onItemFocus,
  onListKeydown,
} = useOrbitStage({ products: ordered, stage, tagline, moon, core, items: itemRefs })

const logoStyle = { '--logo-url': `url(${logoUrl})` }
</script>

<template>
  <div class="orbit-root" :data-ready="ready || undefined">
    <section
      ref="stage"
      class="orbit"
      :class="{ 'orbit--grid': view === 'grid' }"
      aria-labelledby="orbit-title"
      @pointerdown="onPointerDown"
    >
      <div ref="moon" class="orbit__moon" aria-hidden="true">
        <DitherImage name="moon" alt="" aspect="1" priority />
      </div>
      <span ref="core" class="orbit__core" :style="logoStyle" aria-hidden="true" />
      <h1 id="orbit-title" ref="tagline" class="orbit__tagline">{{ SITE.tagline }}</h1>

      <ul class="orbit__items" role="list" aria-label="Products" @keydown="onListKeydown">
        <OrbitItem
          v-for="(product, i) in ordered"
          :key="product.path"
          ref="itemRefs"
          :product="product"
          :spec="ORBIT_SPECS[product.slug] ?? DEFAULT_ORBIT_SPEC"
          :index="i"
          :ready="ready"
          @click="onItemClick($event, i)"
          @focus="onItemFocus(i)"
        />
      </ul>
    </section>

    <div class="orbit__bar" :class="{ 'orbit__bar--hidden': barHidden }">
      <OrbitToggle :view="view" @update:view="setView" />
      <span class="orbit__hint" :class="`orbit__hint--${hint}`" aria-hidden="true">{{ hintText }}</span>
    </div>
  </div>
</template>

<style scoped>
.orbit-root {
  display: none;
}

@media (max-width: 767px) {
  .orbit-root {
    display: block;
  }
}

.orbit {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  contain: layout paint;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
  background: var(--surface-page);
  color: var(--text-primary);
}

.orbit--dragging {
  cursor: grabbing;
}

/* With JS the stage keeps one screen while the orbit mounts, so the footer
   never jumps; without JS the fallback grid flows and the page scrolls. */
.js .orbit-root:not([data-ready]) .orbit,
.orbit-root[data-ready] .orbit {
  height: 100svh;
}

.orbit__moon {
  position: absolute;
  left: 0;
  top: 0;
  width: var(--moon-size, 0px);
  height: var(--moon-size, 0px);
  z-index: 0;
  opacity: 0;
  pointer-events: none;
}

.orbit__core {
  position: absolute;
  left: 0;
  top: 0;
  width: 44px;
  height: 44px;
  z-index: 100;
  background: var(--accent);
  mask: var(--logo-url) center / contain no-repeat;
  -webkit-mask: var(--logo-url) center / contain no-repeat;
  pointer-events: none;
}

.orbit__tagline {
  position: absolute;
  left: max(var(--gutter), env(safe-area-inset-left));
  top: calc(var(--header-h) + var(--space-8));
  z-index: 250;
  margin: 0;
  font-family: var(--font-accent);
  font-style: italic;
  font-size: 1.375rem;
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: 0;
  color: var(--accent);
  pointer-events: none;
  animation: reveal-rise var(--dur-enter) var(--ease-out) 120ms backwards;
}

/* Fallback: a plain two-column grid, readable without JS and before the orbit mounts. */
.orbit__items {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-8) var(--space-4);
  padding: calc(var(--header-h) + var(--space-16)) var(--gutter) var(--space-16);
}

.orbit-root:not([data-ready]) .orbit__item:first-child {
  grid-column: 1 / -1;
  justify-self: center;
  width: min(66%, 16rem);
}

.js .orbit-root:not([data-ready]) .orbit__items {
  opacity: 0;
}

.orbit-root:not([data-ready]) .orbit__moon,
.orbit-root:not([data-ready]) .orbit__core,
.orbit-root:not([data-ready]) .orbit__bar {
  display: none;
}

.orbit-root[data-ready] .orbit__items {
  position: absolute;
  inset: 0;
  display: block;
  padding: 0;
}

.orbit__bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 40;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  padding:
    var(--space-6)
    max(var(--gutter), env(safe-area-inset-right))
    max(var(--space-4), env(safe-area-inset-bottom))
    max(var(--gutter), env(safe-area-inset-left));
  background: linear-gradient(to top, var(--surface-page) 30%, transparent);
  pointer-events: none;
  transition: opacity var(--dur-state) var(--ease-out);
  animation: reveal-fade var(--dur-enter-fast) var(--ease-out) 700ms backwards;
}

.orbit__bar > * {
  pointer-events: auto;
}

.orbit__bar--hidden {
  opacity: 0;
}

.orbit__bar--hidden > * {
  pointer-events: none;
}

.orbit__hint {
  font-size: var(--text-ui);
  letter-spacing: var(--tracking-ui);
  text-transform: uppercase;
  color: var(--text-muted);
  opacity: 0;
  transition: opacity var(--dur-state) var(--ease-out);
}

.orbit__hint--spin,
.orbit__hint--open {
  opacity: 1;
}

.orbit__hint--off {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .orbit__tagline,
  .orbit__bar {
    animation: none;
  }

  .orbit__bar,
  .orbit__hint {
    transition: none;
  }
}
</style>
