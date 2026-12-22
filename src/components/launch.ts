import { animate } from 'motion/react'

const NAMES = '.layer:not([inert]) .item-name'

/**
 * O que foi escrito sai do campo e vira a linha da lista. Chamar antes de adicionar: a linha nova é
 * a que não existia. No início não há lista, então `to` diz para onde o texto vai (e ele se apaga lá).
 */
export function launch(text: string, to?: string) {
  const input = document.querySelector<HTMLElement>('.layer:not([inert]) .composer input')
  if (!input || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const start = input.getBoundingClientRect()
  const before = new Set(document.querySelectorAll(NAMES))
  let tries = 0

  const look = () => {
    const target = to
      ? document.querySelector<HTMLElement>(`.layer:not([inert]) ${to}`)
      : [...document.querySelectorAll<HTMLElement>(NAMES)].find((el) => !before.has(el))
    if (target) fly(target)
    else if (++tries < 12) requestAnimationFrame(look)
  }

  const fly = (target: HTMLElement) => {
    const ghost = document.createElement('span')
    ghost.className = 'ghost'
    ghost.setAttribute('aria-hidden', 'true')
    ghost.textContent = text
    document.body.append(ghost)
    const box = ghost.getBoundingClientRect()
    const y0 = start.top + (start.height - box.height) / 2
    if (!to) target.style.opacity = '0'
    const paint = (p: number) => {
      // o alvo ainda está se acomodando (a lista rola, as linhas abrem espaço): segue a posição dele
      const goal = target.getBoundingClientRect()
      const x = to ? goal.right - box.width : goal.left
      const y = goal.top + (goal.height - box.height) / 2
      ghost.style.transform = `translate(${start.left + (x - start.left) * p}px, ${y0 + (y - y0) * p}px)`
      if (to) ghost.style.opacity = String(Math.max(0, Math.min(1, 2.4 - p * 2.6)))
    }
    paint(0)
    animate(0, 1, {
      type: 'spring', stiffness: 150, damping: 21, restDelta: 0.004,
      onUpdate: paint,
      onComplete: () => { ghost.remove(); target.style.removeProperty('opacity') },
    })
  }
  requestAnimationFrame(look)
}
