/** Lays a sticky-header stand-in (z-index 1, earlier in the DOM) over the whole container. */
export function coverWithStickyHeader(container: HTMLElement) {
  const header = document.createElement('div')
  header.style.cssText = 'position: absolute; inset: 0; z-index: 1'
  container.style.position = 'relative'
  container.prepend(header)
  return header
}

export function elementAtCentreOf(element: Element | null) {
  const { left, top, width, height } = element!.getBoundingClientRect()
  return document.elementFromPoint(left + width / 2, top + height / 2)
}
