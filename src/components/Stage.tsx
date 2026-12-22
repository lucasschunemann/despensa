import { animate, cubicBezier, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { View } from './TabBar'

const ORDER: View[] = ['inicio', 'lista', 'contas', 'desejos']
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = cubicBezier(0.32, 0.72, 0, 1)
/** Trecho de uma animação maior: começa em `from` e dura `length`, na curva do iOS. */
const span = (p: number, from: number, length: number) => ease(clamp((p - from) / length))

/**
 * Troca de tela. No início, cada linha ("mercado 4") é o próprio cabeçalho do módulo: ao abrir, ela
 * viaja até o topo, as vizinhas se afastam e a lista entra em sequência. Na volta, o caminho inverso.
 * Entre módulos, tudo entra do lado da aba, uma linha depois da outra.
 */
export function Stage({ view, children }: { view: View; children: (view: View) => ReactNode }) {
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const opened = useRef(false)
  const [pair, setPair] = useState<{ current: View; leaving: View | null }>({ current: view, leaving: null })
  if (pair.current !== view) setPair({ current: view, leaving: pair.current })

  useLayoutEffect(() => {
    const { current, leaving } = pair
    if (!leaving && opened.current) return
    const layer = (id: View) => root.current?.querySelector<HTMLElement>(`[data-layer="${id}"]`)
    const entering = layer(current)
    const exiting = leaving ? layer(leaving) : null
    const finish = () => {
      opened.current = true
      if (leaving) setPair((now) => (now.current === current ? { current, leaving: null } : now))
    }
    if (reduced || !entering) { finish(); return }

    const touched = new Set<HTMLElement>()
    const set = (el: HTMLElement | null | undefined, style: Partial<CSSStyleDeclaration>) => {
      if (!el) return
      touched.add(el)
      Object.assign(el.style, style)
    }
    const clear = () => { for (const el of touched) for (const name of ['transform', 'opacity', 'visibility', 'filter']) el.style.removeProperty(name) }
    const steps: Array<(p: number) => void> = []

    const home = current === 'inicio' || leaving === 'inicio'
    const module = current === 'inicio' ? leaving : current
    const from = home ? exiting?.querySelector<HTMLElement>(`[data-shared="${module}"]`) : null
    const to = from ? entering.querySelector<HTMLElement>(`[data-shared="${module}"]`) : null
    const side = !leaving || home ? 0 : ORDER.indexOf(current) > ORDER.indexOf(leaving) ? 1 : -1

    // o que entra: títulos e linhas que cabem na tela, um pouco depois do outro
    const bottom = root.current!.clientHeight
    const parts = [...entering.querySelectorAll<HTMLElement>('[data-rise], .swipe, .wish-when')]
      .filter((el) => el !== to && el.getBoundingClientRect().top < bottom)
      .slice(0, 14)
    steps.push((p) => parts.forEach((el, i) => {
      // o título que viaja chega antes: a lista só entra com o caminho livre
      const q = span(p, (from ? 0.27 : side ? 0.12 : 0) + i * 0.028, 0.44)
      set(el, {
        opacity: String(q),
        transform: side ? `translateX(${side * 56 * (1 - q)}px)` : `translateY(${28 * (1 - q)}px)`,
        filter: q < 1 && el.hasAttribute('data-rise') ? `blur(${(6 * (1 - q)).toFixed(2)}px)` : '',
      })
    }))

    if (exiting) {
      set(exiting.querySelector<HTMLElement>('.navbar'), { opacity: '0' })
      const scroll = exiting.querySelector<HTMLElement>('.scroll')
      const middle = from?.getBoundingClientRect().top ?? 0
      const others = leaving === 'inicio' ? [...exiting.querySelectorAll<HTMLElement>('[data-rise]')].filter((el) => el !== from) : []
      const away = others.map((el) => (el.getBoundingClientRect().top < middle ? -1 : 1))
      steps.push((p) => {
        others.forEach((el, i) => set(el, { transform: `translateY(${away[i] * 60 * span(p, 0, 0.5)}px)` }))
        set(scroll, { opacity: String(1 - clamp(p / (side ? 0.18 : 0.14))), transform: side ? `translateX(${side * -36 * span(p, 0, 0.5)}px)` : '' })
      })
    }
    if (from && to) {
      const a = from.getBoundingClientRect()
      const b = to.getBoundingClientRect()
      set(from, { visibility: 'hidden' })
      steps.push((p) => {
        const rest = 1 - span(p, 0, 0.62)
        set(to, { transform: `translate(${(a.left - b.left) * rest}px, ${(a.top - b.top) * rest}px)` })
      })
    }

    const paint = (p: number) => steps.forEach((run) => run(p))
    paint(0)
    const controls = animate(0, 1, { duration: 0.95, ease: 'linear', onUpdate: paint, onComplete: () => { clear(); finish() } })
    return () => { controls.stop(); clear() }
  }, [pair, reduced])

  return (
    <div className="stage" ref={root}>
      {ORDER.filter((id) => id === pair.current || id === pair.leaving).map((id) => {
        const gone = id !== pair.current
        return (
          <div key={id} className="layer" data-layer={id} inert={gone} aria-hidden={gone || undefined}>
            {children(id)}
          </div>
        )
      })}
    </div>
  )
}
