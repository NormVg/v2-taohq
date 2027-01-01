/**
 * Tracks which child of a list is crossing the middle of the viewport while
 * the page scrolls. The browser owns the scrolling; this only observes it.
 */
export function useScrollPages(list: Readonly<Ref<HTMLElement | null>>) {
  const active = ref(0)
  let observer: IntersectionObserver | null = null

  function goTo(index: number) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    list.value?.children[index]?.scrollIntoView({
      block: 'center',
      behavior: reduceMotion ? 'instant' : 'smooth',
    })
  }

  onMounted(() => {
    if (!list.value) return
    const pages = Array.from(list.value.children)
    observer = new IntersectionObserver((entries) => {
      const centred = entries.find(entry => entry.isIntersecting)
      if (centred) active.value = pages.indexOf(centred.target)
      // Shrinks the viewport to its centre line, so at most one page touches it.
    }, { rootMargin: '-50% 0px' })
    pages.forEach(page => observer?.observe(page))
  })

  onBeforeUnmount(() => observer?.disconnect())

  return { active: readonly(active), goTo }
}
