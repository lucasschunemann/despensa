import { animate, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { View } from './TabBar'

const ORDER: View[] = ['inicio', 'lista', 'contas', 'desejos']
const RADIUS = 28

/**
 * Troca de tela. Entre o início e um módulo, o painel cresce até virar a tela e encolhe de volta
 * para o mesmo lugar. Entre módulos, o conteúdo entra do lado da aba. O campo de baixo não se move.
 */
export function Stage({ view, children }: { view: View; children: (view: View) => ReactNode }) {
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const [pair, setPair] = useState<{ current: View; leaving: View | null }>({ current: view, leaving: null })
  if (pair.current !== view) setPair({ current: view, leaving: pair.current })

  useLayoutEffect(() => {
    const { current, leaving } = pair
    if (!leaving) return
    const content = (id: View) => root.current?.querySelector<HTMLElement>(`[data-layer="${id}"] .screen-content`)
    const entering = content(current)
    const exiting = content(leaving)
    const finish = () => setPair((now) => (now.current === current ? { current, leaving: null } : now))
    if (reduced || !entering || !exiting) { finish(); return }

    let paint: (p: number) => void
    const home = current === 'inicio' ? entering : leaving === 'inicio' ? exiting : null
    const module = home === entering ? exiting : entering
    const tile = home?.querySelector<HTMLElement>(`[data-tile="${home === entering ? leaving : current}"]`)

    const clear = () => {
      tile?.style.removeProperty('opacity')
      for (const el of [entering, exiting]) for (const name of ['transform', 'opacity', 'clip-path', 'transform-origin', 'will-change']) el.style.removeProperty(name)
    }
    if (home && tile) {
      const box = tile.getBoundingClientRect()
      const frame = module.getBoundingClientRect()
      const s = box.width / frame.width
      const x = box.left - frame.left
      const y = box.top - frame.top
      const cut = Math.max(0, frame.height - box.height / s)
      const opening = home === exiting
      module.style.transformOrigin = '0 0'
      paint = (progress) => {
        const p = opening ? progress : 1 - progress
        const q = 1 - p
        module.style.transform = `translate(${x * q}px, ${y * q}px) scale(${s + (1 - s) * p})`
        module.style.clipPath = `inset(0px 0px ${Math.max(0, cut * q)}px 0px round ${Math.max(0, (RADIUS / s) * q)}px)`
        module.style.opacity = String(Math.min(1, Math.max(0, p * 3.2)))
        // o painel some enquanto a tela aparece: o pote nunca é visto em dobro
        tile.style.opacity = String(Math.min(1, Math.max(0, 1 - p * 5)))
        home.style.transform = `scale(${1 - 0.06 * p})`
        home.style.opacity = String(1 - 0.6 * Math.min(1, Math.max(0, p)))
      }
    } else {
      const side = ORDER.indexOf(current) > ORDER.indexOf(leaving) ? 1 : -1
      paint = (p) => {
        entering.style.transform = `translateX(${side * 64 * (1 - p)}px)`
        entering.style.opacity = String(Math.min(1, Math.max(0, p * 1.4)))
        exiting.style.transform = `translateX(${side * -36 * p}px)`
        exiting.style.opacity = String(Math.max(0, 1 - p * 2.4))
      }
    }
    for (const el of [entering, exiting]) el.style.willChange = 'transform, opacity'
    paint(0)
    const controls = animate(0, 1, { type: 'spring', stiffness: 320, damping: 34, onUpdate: paint, onComplete: finish })
    return () => { controls.stop(); clear() }
  }, [pair, reduced])

  return (
    <div className="stage" ref={root}>
      {ORDER.filter((id) => id === pair.current || id === pair.leaving).map((id) => {
        const gone = id !== pair.current
        return (
          <div key={id} className={`layer${id === 'inicio' ? ' is-home' : ''}`} data-layer={id} inert={gone} aria-hidden={gone || undefined}>
            {children(id)}
          </div>
        )
      })}
    </div>
  )
}
