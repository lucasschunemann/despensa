import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, useVelocity } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { haptic } from '../lib/haptics'
import { sound } from '../lib/sound'
import { Mark } from './Avatar'
import { Icon, type IconName } from './ui'

export type View = 'inicio' | 'lista' | 'contas' | 'desejos'

const TABS: Array<{ id: View; label: string; icon: IconName }> = [
  { id: 'inicio', label: 'início', icon: 'home' },
  { id: 'lista', label: 'mercado', icon: 'basket' },
  { id: 'contas', label: 'contas', icon: 'receipt' },
  { id: 'desejos', label: 'desejos', icon: 'heart' },
]

interface Props {
  view: View
  onChange: (view: View) => void
  /** só informação crítica ganha selo */
  badges?: Partial<Record<View, number>>
}

const SPRING = { stiffness: 460, damping: 33, mass: 0.9 }
const LAST = TABS.length - 1

function TabFace({ tab, badge }: { tab: (typeof TABS)[number]; badge: number }) {
  return (
    <>
      <span className="tab-icon">
        <Icon name={tab.icon} size={25} />
        {badge > 0 && <span className="tab-badge" aria-hidden>{badge > 9 ? '9+' : badge}</span>}
      </span>
      <span className="tab-label">{tab.label}</span>
    </>
  )
}

/**
 * Cápsula de vidro no celular; barra lateral a partir de 900px. A lente mostra a aba atual, desliza
 * até a próxima e também pode ser arrastada: soltar abre a aba que está embaixo dela.
 */
export function TabBar({ view, onChange, badges }: Props) {
  const reduced = useReducedMotion()
  const nav = useRef<HTMLElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const index = TABS.findIndex((tab) => tab.id === view)
  // posição da lente, contada em abas (0 = início)
  const target = useMotionValue(index)
  const spring = useSpring(target, SPRING)
  const at = reduced ? target : spring
  const speed = useVelocity(at)
  const stretch = useTransform(speed, (v) => (reduced ? 0 : Math.min(0.2, Math.abs(v) * 0.014)))
  const x = useTransform(at, (v) => `${v * 100}%`)
  const scaleX = useTransform(stretch, (v) => 1 + v)
  const scaleY = useTransform(stretch, (v) => 1 - v * 0.55)
  const copyX = useTransform(at, (v) => `${(-v * 100) / TABS.length}%`)
  const [held, setHeld] = useState(false)
  const press = useRef<{ x: number; moved: boolean; over: number } | null>(null)
  const swallow = useRef(false)

  useEffect(() => {
    target.set(index)
    document.documentElement.dataset.bar = 'full'
    document.documentElement.dataset.view = TABS[index].id
  }, [index, target])
  // a aba de baixo fica recortada onde a lente está, para o ícone não aparecer em dobro
  useMotionValueEvent(at, 'change', (v) => nav.current?.style.setProperty('--at', v.toFixed(4)))

  const go = (next: View) => {
    if (next === view) {
      document.querySelector('.layer:not([inert]) .scroll')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
      return
    }
    haptic('light')
    sound.tick()
    onChange(next)
  }

  const place = (clientX: number) => {
    const box = row.current!.getBoundingClientRect()
    return Math.max(0, Math.min(LAST, ((clientX - box.left) / box.width) * TABS.length - 0.5))
  }
  const release = (commit: boolean) => {
    const current = press.current
    press.current = null
    setHeld(false)
    if (!current?.moved) return
    swallow.current = true
    setTimeout(() => { swallow.current = false }, 0)
    const next = commit ? Math.round(target.get()) : index
    target.set(next)
    if (next !== index) onChange(TABS[next].id)
  }

  return (
    <nav className={`tabbar${held ? ' is-held' : ''}`} aria-label="Navegação principal" ref={nav} style={{ '--at': index } as CSSProperties}>
      <div className="tabbar-brand" aria-hidden><Mark size={22} /><span>despensa</span></div>
      <div
        className="tabs"
        ref={row}
        onPointerDown={(e) => {
          if (e.button !== 0 || matchMedia('(min-width: 900px)').matches) return
          press.current = { x: e.clientX, moved: false, over: index }
          setHeld(true)
        }}
        onPointerMove={(e) => {
          const current = press.current
          if (!current) return
          if (!current.moved) {
            if (Math.abs(e.clientX - current.x) < 8) return
            current.moved = true
            e.currentTarget.setPointerCapture(e.pointerId)
          }
          const next = place(e.clientX)
          target.set(next)
          if (Math.round(next) !== current.over) {
            current.over = Math.round(next)
            haptic('light')
            sound.tick()
          }
        }}
        onPointerUp={() => release(true)}
        onPointerCancel={() => release(false)}
        onPointerLeave={() => { if (!press.current?.moved) release(false) }}
        // arrastar a lente não pode virar também um toque na aba embaixo do dedo
        onClickCapture={(e) => { if (swallow.current) { e.preventDefault(); e.stopPropagation() } }}
      >
        <div className="tabs-row">
          {TABS.map((tab) => {
            const badge = badges?.[tab.id] ?? 0
            return (
              <button
                key={tab.id}
                type="button"
                className="tab"
                aria-current={tab.id === view ? 'page' : undefined}
                aria-label={badge ? `${tab.label}, ${badge} em atraso` : tab.label}
                onClick={() => go(tab.id)}
              >
                <TabFace tab={tab} badge={badge} />
              </button>
            )
          })}
        </div>
        <motion.div className="lens" style={{ x }} aria-hidden>
          <motion.div className="lens-glass" style={{ scaleX, scaleY }}>
            <div className="lens-view">
              <motion.div className="lens-copy" style={{ x: copyX }}>
                {TABS.map((tab) => <span key={tab.id} className="tab"><TabFace tab={tab} badge={badges?.[tab.id] ?? 0} /></span>)}
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </nav>
  )
}
