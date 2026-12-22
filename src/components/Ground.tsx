/** O chão neutro atrás das folhas. Parado; só recebe a onda de cor quando algo se conclui. */
export function Ground() {
  return <div className="ground" aria-hidden />
}

/** Uma onda burgundy, bem leve, sai do elemento: item no pote, conta paga, compra finalizada. */
export function pulse(from: Element | null | undefined, strength = 0.6) {
  const ground = document.querySelector('.ground')
  if (!ground || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const box = from.getBoundingClientRect()
  const ring = document.createElement('i')
  ring.className = 'ripple'
  ring.style.left = `${box.left + box.width / 2}px`
  ring.style.top = `${box.top + box.height / 2}px`
  ground.append(ring)
  ring.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.12)', opacity: strength },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
    ],
    { duration: 1100, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
  ).finished.finally(() => ring.remove())
}
