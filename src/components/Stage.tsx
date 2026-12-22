import { animate, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Field, stir } from './Field'
import type { View } from './TabBar'

const ORDER: View[] = ['inicio', 'lista', 'contas', 'desejos']
const clamp = (v: number) => Math.max(0, Math.min(1, v))

/**
 * Troca de tela. O vinho fica parado atrás de tudo. Do início para um módulo, a folha clara sobe e o
 * objeto do módulo (pote, régua, capas) voa do painel até o lugar dele; na volta, faz o caminho
 * inverso. Entre módulos, o conteúdo entra do lado da aba e a folha escorrega até a nova altura.
 */
export function Stage({ view, children }: { view: View; children: (view: View) => ReactNode }) {
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const [pair, setPair] = useState<{ current: View; leaving: View | null }>({ current: view, leaving: null })
  if (pair.current !== view) setPair({ current: view, leaving: pair.current })

  useLayoutEffect(() => {
    const { current, leaving } = pair
    if (!leaving) return
    const layer = (id: View) => root.current?.querySelector<HTMLElement>(`[data-layer="${id}"]`)
    const entering = layer(current)
    const exiting = layer(leaving)
    const finish = () => setPair((now) => (now.current === current ? { current, leaving: null } : now))
    if (reduced || !entering || !exiting) { finish(); return }

    const touched = new Set<HTMLElement>()
    const set = (el: HTMLElement | null | undefined, style: Partial<CSSStyleDeclaration>) => {
      if (!el) return
      touched.add(el)
      Object.assign(el.style, style)
    }
    const clear = () => { for (const el of touched) for (const name of ['transform', 'opacity', 'visibility', 'z-index']) el.style.removeProperty(name) }
    const part = (el: HTMLElement, selector: string) => el.querySelector<HTMLElement>(selector)

    const home = current === 'inicio' || leaving === 'inicio'
    const module = current === 'inicio' ? leaving : current
    const height = root.current!.clientHeight
    const steps: Array<(p: number) => void> = []

    set(part(exiting, '.navbar'), { opacity: '0' })
    const inPaper = part(entering, '.paper')
    const outPaper = part(exiting, '.paper')
    const inTop = inPaper?.getBoundingClientRect().top ?? 0
    const outTop = outPaper?.getBoundingClientRect().top ?? 0

    if (home) {
      // o mesmo objeto nas duas telas: parte de onde estava e cresce até o lugar novo
      const from = part(exiting, `[data-shared="${module}"]`)
      const to = part(entering, `[data-shared="${module}"]`)
      if (from && to) {
        const a = from.getBoundingClientRect()
        const b = to.getBoundingClientRect()
        const s = b.width ? a.width / b.width : 1
        const x = a.left + a.width / 2 - b.left - b.width / 2
        const y = a.top + a.height / 2 - b.top - b.height / 2
        set(from, { visibility: 'hidden' })
        steps.push((p) => set(to, { transform: `translate(${x * (1 - p)}px, ${y * (1 - p)}px) scale(${s + (1 - s) * p})`, zIndex: '3' }))
      }
      const rising = [...entering.querySelectorAll<HTMLElement>('[data-rise]')].filter((el) => !el.querySelector(`[data-shared="${module}"]`))
      steps.push((p) => rising.forEach((el, i) => {
        const q = clamp((p - 0.12 - Math.min(i, 5) * 0.05) / 0.6)
        set(el, { opacity: String(q), transform: `translateY(${(1 - q) ** 2 * 26}px)` })
      }))
      if (inPaper) steps.push((p) => set(inPaper, { transform: `translateY(${(height - inTop + 80) * (1 - p)}px)` }))
      if (outPaper) {
        steps.push((p) => {
          set(outPaper, { transform: `translateY(${(height - outTop + 80) * p}px)` })
          set(part(exiting, '.hero-body'), { opacity: String(1 - clamp(p * 3.4)) })
        })
      } else steps.push((p) => set(part(exiting, '.scroll'), { opacity: String(1 - clamp(p * 3.4)), transform: `scale(${1 - 0.04 * p})` }))
    } else {
      const side = ORDER.indexOf(current) > ORDER.indexOf(leaving) ? 1 : -1
      const inHero = part(entering, '.hero-body')
      const outHero = part(exiting, '.hero-body')
      const inside = [...(inPaper?.children ?? [])] as HTMLElement[]
      steps.push((p) => {
        set(inHero, { transform: `translateX(${side * 110 * (1 - p)}px)`, opacity: String(clamp(p * 1.7 - 0.35)) })
        set(outHero, { transform: `translateX(${side * -80 * p}px)`, opacity: String(1 - clamp(p * 2.6)) })
        // as duas folhas andam juntas, então a borda nunca se parte
        set(inPaper, { transform: `translateY(${(outTop - inTop) * (1 - p)}px)` })
        inside.forEach((el) => set(el, { opacity: String(clamp(p * 1.5 - 0.1)), transform: `translateX(${side * 44 * (1 - p)}px)` }))
        set(outPaper, { transform: `translateY(${(inTop - outTop) * p}px)` })
      })
    }

    const paint = (p: number) => steps.forEach((run) => run(p))
    stir(home ? 0.9 : 0.6)
    paint(0)
    const controls = animate(0, 1, { type: 'spring', stiffness: 210, damping: 26, restDelta: 0.002, onUpdate: paint, onComplete: finish })
    return () => { controls.stop(); clear() }
  }, [pair, reduced])

  return (
    <div className="stage" ref={root}>
      <Field />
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
