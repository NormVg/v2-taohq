<script setup lang="ts">
/**
 * One product in the phone orbit: cropped dithered art with its name below.
 * The orbit composable drives its transform, opacity and frame directly.
 */
import { ART_MANIFEST, ART_STEPS } from '#shared/constants/art-manifest'
import type { OrbitSpec } from '~/constants/orbit'
import type { Product } from '~/utils/product'

const props = defineProps<{
  product: Product
  spec: OrbitSpec
  index: number
  ready: boolean
}>()

const emit = defineEmits<{ click: [event: MouseEvent]; focus: [] }>()

const root = ref<HTMLElement | null>(null)
const link = ref<HTMLAnchorElement | null>(null)
const img = ref<HTMLImageElement | null>(null)
const name = ref<HTMLSpanElement | null>(null)

defineExpose({ root, link, img, name })

const art = computed(() => ART_MANIFEST[props.product.art])
const finalFrame = computed(() => `/art/${props.product.art}/${ART_STEPS - 1}.png`)
const artStyle = computed(() => {
  const { width, height, focus } = art.value
  return {
    '--frame': props.spec.frame,
    '--art-ratio': `${width} / ${height}`,
    '--focus-x': focus.x,
    '--focus-y': focus.y,
    '--focus-size': focus.size,
  }
})

function onClick(event: MouseEvent, navigate: (event?: MouseEvent) => unknown) {
  emit('click', event)
  if (!event.defaultPrevented) navigate(event)
}
</script>

<template>
  <li ref="root" class="orbit__item" :class="{ 'orbit__item--ready': ready }" :style="artStyle">
    <NuxtLink :to="product.path" custom v-slot="{ href, navigate }">
      <a
        ref="link"
        v-sound="'tick'"
        class="orbit__link"
        :href="href ?? undefined"
        draggable="false"
        @click="onClick($event, navigate)"
        @focus="emit('focus')"
      >
        <span class="orbit__art" :class="{ 'orbit__art--soft': spec.soft }">
          <img
            ref="img"
            class="orbit__img"
            :src="finalFrame"
            :alt="product.artAlt"
            loading="lazy"
            decoding="async"
            draggable="false"
          >
        </span>
        <span ref="name" class="orbit__name">{{ product.title }}</span>
      </a>
    </NuxtLink>
  </li>
</template>

<style scoped>
.orbit__item {
  min-width: 0;
}

.orbit__item--ready {
  position: absolute;
  left: 0;
  top: 0;
  width: var(--S);
}

.orbit__link {
  position: relative;
  display: block;
  outline-offset: 6px;
  -webkit-tap-highlight-color: transparent;
}

.orbit__item--ready .orbit__link {
  transform-origin: 0 0;
  will-change: transform, opacity;
}

.orbit__art {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: var(--frame);
  overflow: hidden;
  transition: transform var(--dur-press) var(--ease-out);
}

.orbit__art--soft {
  mask-image: radial-gradient(closest-side, #000 74%, transparent);
  -webkit-mask-image: radial-gradient(closest-side, #000 74%, transparent);
}

.orbit__img {
  position: absolute;
  left: 50%;
  top: 50%;
  width: calc(100% / var(--focus-size));
  max-width: none;
  height: auto;
  aspect-ratio: var(--art-ratio);
  object-fit: fill;
  transform: translate(calc(var(--focus-x) * -100%), calc(var(--focus-y) * -100%));
  pointer-events: none;
  -webkit-user-drag: none;
}

.orbit__img--pixel {
  image-rendering: pixelated;
}

.orbit__name {
  display: block;
  margin-top: var(--space-2);
  font-family: var(--font-display);
  font-size: 1.5rem;
  line-height: 1;
  text-align: center;
  color: var(--text-primary);
}

.orbit__item--ready .orbit__name {
  position: absolute;
  top: 100%;
  left: 50%;
  margin: 0;
  text-align: left;
  white-space: nowrap;
  transform-origin: 0 0;
}

.orbit__link:active .orbit__art {
  transform: scale(0.95);
}

.orbit__link:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 6px;
}

@media (prefers-reduced-motion: reduce) {
  .orbit__art {
    transition: none;
  }
}
</style>
