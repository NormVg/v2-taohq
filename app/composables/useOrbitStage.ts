import { ART_STEPS } from '#shared/constants/art-manifest'
import { DEFAULT_ORBIT_SPEC, ORBIT_SPECS, type OrbitView } from '~/constants/orbit'
import type { OrbitItemHandle } from '~/types/orbit'
import { preloadFrame } from '~/utils/art-frames'
import type { Product } from '~/utils/product'

interface OrbitStageOptions {
  products: ComputedRef<Product[]>
  stage: Ref<HTMLElement | null>
  tagline: Ref<HTMLElement | null>
  moon: Ref<HTMLElement | null>
  core: Ref<HTMLElement | null>
  items: Ref<OrbitItemHandle[]>
}

/** Slow idle drift, in radians per second. */
const AUTO_SPEED = 0.13
/** How long the orbit rests after a touch before drifting again. */
const AUTO_RESUME_DELAY = 2500
/** Critically damped spring that settles a spin on the nearest product. */
const SNAP_STIFFNESS = 80
const SNAP_DAMPING = 2 * Math.sqrt(SNAP_STIFFNESS)
const DRAG_THRESHOLD = 6
const HINT_OPEN_MS = 2600
const GRID_BOTTOM_CLEARANCE = 112
const GRID_NAME_HEIGHT = 34
const GRID_ROW_GAP = 32
const GRID_ROW_GAP_INNER = 32

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function out(value: number) {
  return 1 - Math.pow(1 - clamp01(value), 4)
}

function io(value: number) {
  const x = clamp01(value)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function normalizeAngle(angle: number) {
  const twoPi = Math.PI * 2
  return ((angle + Math.PI) % twoPi + twoPi) % twoPi - Math.PI
}

/**
 * The phone home orbit: layout, drag-to-spin, snap, view switch and the
 * coarse → fine art frames. All per-frame writes go straight to the DOM
 * inside one rAF; Vue state only changes on interaction.
 */
export function useOrbitStage(options: OrbitStageOptions) {
  const { products, stage, tagline, moon, core, items } = options
  const nuxtApp = useNuxtApp()

  const view = ref<OrbitView>('orbit')
  const ready = ref(false)
  const barHidden = ref(false)
  const hint = ref<'spin' | 'open' | 'off'>('spin')
  const hintText = computed(() => (hint.value === 'spin' ? 'Drag to spin' : 'Tap to open'))

  // Plain animation state: the rAF loop never touches Vue reactivity.
  let active = false
  let raf = 0
  let W = 0
  let H = 0
  let S = 0
  let moonSize = 0
  let gutter = 16
  let rot = -0.35
  let vel = 0
  let grid = false
  let sw = -1e9
  let t0 = 0
  let last = 0
  let lastInteraction = -1e9
  let snapTarget: number | null = null
  let drag: { x: number; t: number } | null = null
  let moved = 0
  let suppressClick = false
  let calm = false
  let hasDragged = false
  let hintTimer = 0
  let frameState: number[] = []
  let onScreen = true
  let pageVisible = true
  let phoneQuery: MediaQueryList | null = null
  let motionQuery: MediaQueryList | null = null
  let footerObserver: IntersectionObserver | null = null
  let stageObserver: IntersectionObserver | null = null

  const gridGeo = {
    krakenW: 0,
    krakenH: 0,
    krakenY: 0,
    colW: 0,
    artW: 0,
    artH: 0,
    row1Top: 0,
    rowH: 0,
    height: 0,
  }

  const frameCache = new Map<string, string[]>()

  function frameUrls(product: Product) {
    let urls = frameCache.get(product.art)
    if (!urls) {
      urls = Array.from({ length: ART_STEPS }, (_, step) => `/art/${product.art}/${step}.png`)
      frameCache.set(product.art, urls)
    }
    return urls
  }

  function specFor(product: Product) {
    return ORBIT_SPECS[product.slug] ?? DEFAULT_ORBIT_SPEC
  }

  function computeGrid() {
    const el = stage.value
    if (!el) return
    const n = products.value.length
    const taglineBottom = tagline.value
      ? tagline.value.getBoundingClientRect().bottom - el.getBoundingClientRect().top
      : 128
    const topInset = taglineBottom + 28
    const krakenSpec = specFor(products.value[0]!)
    const krakenW = W * 0.66
    const krakenH = krakenW / krakenSpec.frame
    const krakenY = topInset + krakenH / 2
    const colW = (W - gutter * 2) / 2
    const artW = colW * 0.84
    const artH = artW
    const row1Top = krakenY + krakenH / 2 + GRID_NAME_HEIGHT + GRID_ROW_GAP
    const rowH = artH + GRID_NAME_HEIGHT + GRID_ROW_GAP_INNER
    const rows = Math.max(0, Math.ceil((n - 1) / 2))
    gridGeo.krakenW = krakenW
    gridGeo.krakenH = krakenH
    gridGeo.krakenY = krakenY
    gridGeo.colW = colW
    gridGeo.artW = artW
    gridGeo.artH = artH
    gridGeo.row1Top = row1Top
    gridGeo.rowH = rowH
    gridGeo.height = row1Top + artH + Math.max(0, rows - 1) * rowH + GRID_NAME_HEIGHT + GRID_BOTTOM_CLEARANCE
  }

  function cell(index: number) {
    if (index === 0) {
      return { x: W / 2, y: gridGeo.krakenY, s: gridGeo.krakenW / S }
    }
    const col = (index - 1) % 2
    const row = Math.floor((index - 1) / 2)
    return {
      x: gutter + gridGeo.colW * col + gridGeo.colW / 2,
      y: gridGeo.row1Top + gridGeo.artH / 2 + row * gridGeo.rowH,
      s: gridGeo.artW / S,
    }
  }

  function layout() {
    const el = stage.value
    if (!el) return
    W = el.clientWidth
    H = grid ? window.innerHeight : el.clientHeight
    S = Math.min(170, W * 0.37, H * 0.28)
    moonSize = Math.min(W * 0.86, H * 0.52)
    gutter = parseFloat(getComputedStyle(el).getPropertyValue('--gutter')) || 16
    el.style.setProperty('--S', `${S}px`)
    el.style.setProperty('--moon-size', `${moonSize}px`)
    items.value.forEach((item) => {
      if (item?.name) item.name.dataset.w = String(item.name.offsetWidth)
    })
    computeGrid()
    if (grid) el.style.height = `${gridGeo.height}px`
  }

  function paint(now: number) {
    const el = stage.value
    if (!el) return
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const list = products.value
    const n = list.length
    if (!n) return
    const step = (Math.PI * 2) / n
    const isGrid = grid

    if (!drag && !isGrid) {
      if (snapTarget !== null) {
        if (calm) {
          rot = snapTarget
          vel = 0
          snapTarget = null
        } else {
          const steps = Math.max(1, Math.ceil(dt / 0.008))
          const h = dt / steps
          for (let i = 0; i < steps; i++) {
            const a = (snapTarget - rot) * SNAP_STIFFNESS - vel * SNAP_DAMPING
            vel += a * h
            rot += vel * h
          }
          if (Math.abs(snapTarget - rot) < 0.0005 && Math.abs(vel) < 0.005) {
            rot = snapTarget
            vel = 0
            snapTarget = null
          }
        }
      } else {
        rot += vel * dt
        vel *= Math.pow(0.06, dt)
        if (!calm && now - lastInteraction > AUTO_RESUME_DELAY) rot += AUTO_SPEED * dt
      }
    }

    const cx = W / 2
    const cy = H * 0.5 + 12
    const Rx = W * 0.36
    const Ry = H * 0.25
    const gk = calm ? 1 : io((now - sw) / 620)
    const g0 = isGrid ? gk : 1 - gk

    if (moon.value) {
      moon.value.style.transform = `translate(${(cx - moonSize / 2).toFixed(2)}px, ${(cy - moonSize / 2).toFixed(2)}px)`
      moon.value.style.opacity = String(0.34 * (1 - g0) * (calm ? 1 : out((now - t0) / 1200)))
    }
    if (core.value) {
      core.value.style.transform = `translate(${(cx - 22).toFixed(2)}px, ${(cy - 22).toFixed(2)}px) scaleX(${calm ? 1 : Math.cos(rot * 2).toFixed(4)})`
      core.value.style.opacity = String(1 - g0)
    }

    for (let i = 0; i < n; i++) {
      const product = list[i]!
      const handle = items.value[i]
      if (!handle?.link || !handle.img || !handle.name) continue
      const spec = specFor(product)
      const e = calm ? 1 : out((now - t0 - 150 - i * 70) / (900 + i * 90))
      const a = i * step + rot
      const z = Math.cos(a)
      const d = (z + 1) / 2
      const bob = calm ? 0 : Math.sin((now / 1000) * (0.7 + i * 0.07) + i * 1.9) * 5
      const ox = cx + Math.sin(a) * Rx * e
      const oy = cy + (spec.latitude * Ry + z * 16) * e + bob
      const os = lerp(0.26, i === 0 ? 1.3 : 1, Math.pow(d, 1.5)) * lerp(0.3, 1, e)
      const q = calm ? 1 : io((now - sw - i * 35) / (460 + i * 30))
      const k = isGrid ? q : 1 - q
      const c = cell(i)
      const x = lerp(ox, c.x, k)
      const y = lerp(oy, c.y, k)
      const s = lerp(os, c.s, k)
      const h = S / spec.frame
      handle.link.style.transform = `translate3d(${(x - (S * s) / 2).toFixed(2)}px, ${(y - (h * s) / 2).toFixed(2)}px, 0) scale(${s.toFixed(4)})`
      handle.link.style.opacity = String(lerp(lerp(0.35, 1, Math.min(1, d * 1.5)), 1, k) * Math.min(1, e * 1.6))
      handle.link.style.zIndex = String(Math.round(k > 0.5 ? 200 : 20 + d * 160))

      const f = k > 0.6 ? 3 : d > 0.6 ? 3 : d > 0.4 ? 2 : d > 0.2 ? 1 : 0
      if (frameState[i] !== f) {
        frameState[i] = f
        const urls = frameUrls(product)
        handle.img.src = urls[f] ?? urls[urls.length - 1]!
        handle.img.classList.toggle('orbit__img--pixel', f < 2)
      }

      const nw = Number(handle.name.dataset.w ?? handle.name.offsetWidth)
      const ns = lerp(lerp(0.7, 1, d), i === 0 ? 1.25 : 0.95, k) / s
      handle.name.style.transform = `translate(${(-nw * ns) / 2}px, ${10 / s}px) scale(${ns})`
      handle.name.style.opacity = String(lerp(clamp01((d - 0.88) / 0.1), 1, k))
    }
  }

  function frame(now: number) {
    if (!active) return
    paint(now)
    raf = requestAnimationFrame(frame)
  }

  function startLoop() {
    if (!active || raf || !onScreen || !pageVisible) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  function stopLoop() {
    cancelAnimationFrame(raf)
    raf = 0
  }

  function snapTo(target: number) {
    if (calm) {
      rot = target
      vel = 0
      snapTarget = null
      return
    }
    snapTarget = target
  }

  function bringToFront(index: number) {
    const n = products.value.length
    if (!n) return
    const step = (Math.PI * 2) / n
    snapTo(rot + normalizeAngle(-index * step - rot))
    lastInteraction = performance.now()
  }

  function scrollToTop() {
    const lenis = nuxtApp.$lenis
    if (lenis) lenis.scrollTo(0)
    else window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }

  function setView(next: OrbitView) {
    if (view.value === next) return
    view.value = next
    grid = next === 'grid'
    sw = performance.now()
    vel = 0
    snapTarget = null
    suppressClick = false
    lastInteraction = sw
    const el = stage.value
    if (el) {
      if (grid) {
        computeGrid()
        el.style.height = `${gridGeo.height}px`
      } else {
        el.style.height = ''
        H = el.clientHeight
      }
    }
    hint.value = grid ? 'off' : hasDragged ? 'off' : 'spin'
    scrollToTop()
  }

  function onPointerDown(event: PointerEvent) {
    suppressClick = false
    if (!active || grid) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    moved = 0
    drag = { x: event.clientX, t: performance.now() }
    vel = 0
    snapTarget = null
    lastInteraction = performance.now()
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag) return
    const now = performance.now()
    const dx = event.clientX - drag.x
    const dt = Math.max(0.008, (now - drag.t) / 1000)
    const r = (dx / (W * 0.37)) * 0.9
    rot += r
    vel = lerp(vel, r / dt, 0.5)
    drag = { x: event.clientX, t: now }
    moved += Math.abs(dx)
    if (moved > DRAG_THRESHOLD) {
      stage.value?.classList.add('orbit--dragging')
      if (!hasDragged) {
        hasDragged = true
        hint.value = 'open'
        clearTimeout(hintTimer)
        hintTimer = window.setTimeout(() => {
          hint.value = 'off'
        }, HINT_OPEN_MS)
      }
    }
    lastInteraction = now
  }

  function onPointerUp() {
    if (!drag) return
    const now = performance.now()
    const wasDrag = moved > DRAG_THRESHOLD
    if (wasDrag && now - drag.t > 90) vel = 0
    drag = null
    stage.value?.classList.remove('orbit--dragging')
    if (wasDrag) {
      vel = Math.max(-7, Math.min(7, vel))
      const step = (Math.PI * 2) / Math.max(1, products.value.length)
      const projected = rot + vel * 0.18
      snapTo(Math.round(projected / step) * step)
      lastInteraction = now
    }
    suppressClick = wasDrag
  }

  function onItemClick(event: MouseEvent, index: number) {
    if (event.detail > 0 && suppressClick) {
      suppressClick = false
      event.preventDefault()
      return
    }
    suppressClick = false
    if (grid) return
    const n = products.value.length
    if (!n) return
    const step = (Math.PI * 2) / n
    const a = index * step + rot
    const d = (Math.cos(a) + 1) / 2
    if (d > 0.85) return
    event.preventDefault()
    bringToFront(index)
  }

  function onItemFocus(index: number) {
    if (grid) return
    const link = items.value[index]?.link
    if (!link || !link.matches(':focus-visible')) return
    bringToFront(index)
  }

  function onListKeydown(event: KeyboardEvent) {
    if (grid) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const links = items.value.map(item => item?.link).filter((link): link is HTMLAnchorElement => Boolean(link))
    const current = links.findIndex(link => link === document.activeElement)
    if (current === -1) return
    event.preventDefault()
    const next = (current + (event.key === 'ArrowRight' ? 1 : -1) + links.length) % links.length
    links[next]?.focus()
  }

  function preloadFrames() {
    for (const product of products.value) {
      for (const url of frameUrls(product)) void preloadFrame(url)
    }
  }

  function observeFooter() {
    const footer = document.querySelector('footer')
    if (!footer) return
    footerObserver = new IntersectionObserver(([entry]) => {
      barHidden.value = Boolean(entry?.isIntersecting)
    }, { rootMargin: '0px 0px -30px' })
    footerObserver.observe(footer)
  }

  function observeStage() {
    const el = stage.value
    if (!el) return
    stageObserver = new IntersectionObserver(([entry]) => {
      onScreen = Boolean(entry?.isIntersecting)
      if (onScreen) startLoop()
      else stopLoop()
    })
    stageObserver.observe(el)
  }

  function onVisibilityChange() {
    pageVisible = document.visibilityState === 'visible'
    if (pageVisible) startLoop()
    else stopLoop()
  }

  function onMotionChange() {
    calm = motionQuery?.matches ?? false
  }

  function activate() {
    if (active) return
    active = true
    calm = motionQuery?.matches ?? false
    t0 = performance.now()
    last = t0
    lastInteraction = -1e9
    frameState = []
    ready.value = true
    void nextTick(() => {
      layout()
      preloadFrames()
      observeFooter()
      observeStage()
      paint(performance.now())
      startLoop()
    })
  }

  function deactivate() {
    if (!active) return
    active = false
    stopLoop()
    footerObserver?.disconnect()
    footerObserver = null
    stageObserver?.disconnect()
    stageObserver = null
    ready.value = false
    barHidden.value = false
    stage.value?.style.removeProperty('height')
  }

  function onPhoneChange() {
    if (phoneQuery?.matches) activate()
    else deactivate()
  }

  function onResize() {
    if (!active) return
    layout()
    paint(performance.now())
  }

  onMounted(() => {
    phoneQuery = window.matchMedia('(max-width: 767px)')
    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    calm = motionQuery.matches
    phoneQuery.addEventListener('change', onPhoneChange)
    motionQuery.addEventListener('change', onMotionChange)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    window.addEventListener('pointercancel', onPointerUp, { passive: true })
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibilityChange)
    document.fonts.ready.then(() => {
      if (active) {
        layout()
        paint(performance.now())
      }
    })
    if (phoneQuery.matches) activate()
  })

  onBeforeUnmount(() => {
    deactivate()
    clearTimeout(hintTimer)
    phoneQuery?.removeEventListener('change', onPhoneChange)
    motionQuery?.removeEventListener('change', onMotionChange)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerUp)
    window.removeEventListener('resize', onResize)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })

  return {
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
  }
}
