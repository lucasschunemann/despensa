import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { haptic } from '../lib/haptics'
import { formatBRL } from '../lib/money'
import { sound } from '../lib/sound'
import type { Wish } from '../lib/types'
import { wishEmoji } from '../lib/wishMarks'

/** Foto do desejo, ou o emoji, ou a inicial. */
export function WishArt({ wish }: { wish: Wish }) {
  if (wish.image_url) return <img src={wish.image_url} alt="" draggable={false} />
  return <>{wishEmoji(wish.title) ?? wish.title.charAt(0).toUpperCase()}</>
}

/** Dedo por capa, em px. */
const PACE = 112

/**
 * Os desejos como capas de disco: a do meio de frente, as outras de lado, com reflexo no vinho.
 * Arrastar passa; tocar numa de lado traz para o meio; tocar na do meio abre a edição.
 */
export function Covers({ wishes, whenOf, onOpen }: { wishes: Wish[]; whenOf: (wish: Wish) => string | null; onOpen: (wish: Wish) => void }) {
  const reduced = useReducedMotion()
  const last = wishes.length - 1
  const [index, setIndex] = useState(0)
  const front = Math.min(index, last)
  const at = useMotionValue(0)
  const row = useRef<HTMLDivElement>(null)
  const press = useRef<{ x: number; from: number; moved: boolean; trail: Array<[number, number]> } | null>(null)
  const swallow = useRef(false)
  const run = useRef<{ stop: () => void } | null>(null)
  const direction = useRef(1)

  const paint = useCallback(() => {
    row.current?.querySelectorAll<HTMLElement>('.cover').forEach((el, i) => {
      const off = i - at.get()
      const near = Math.max(-1, Math.min(1, off))
      const far = off - near
      el.style.transform = `translateX(${(near * 108 + far * 46).toFixed(2)}px) translateZ(${(-Math.abs(near) * 120 - Math.abs(far) * 26).toFixed(2)}px) rotateY(${(near * -56).toFixed(2)}deg)`
      el.style.zIndex = String(100 - Math.round(Math.abs(off) * 10))
      el.style.opacity = String(Math.max(0, Math.min(1, 3.6 - Math.abs(off))))
    })
  }, [at])
  useLayoutEffect(paint)
  useEffect(() => at.on('change', paint), [at, paint])

  const focusOn = (next: number) => {
    const goal = Math.max(0, Math.min(last, next))
    if (goal === front) return
    direction.current = goal > front ? 1 : -1
    setIndex(goal)
    haptic('light')
    sound.tick()
  }
  const settle = (goal: number, velocity = 0) => {
    run.current?.stop()
    if (reduced) { at.set(goal); return }
    run.current = animate(at, goal, { type: 'spring', stiffness: 190, damping: 25, velocity })
  }
  const go = (next: number) => { focusOn(next); settle(Math.max(0, Math.min(last, next))) }

  // alguém apagou ou realizou a capa do meio
  useEffect(() => { if (at.get() > last) settle(last) })

  const release = (e: React.PointerEvent) => {
    const current = press.current
    press.current = null
    if (!current?.moved) return
    swallow.current = true
    setTimeout(() => { swallow.current = false }, 0)
    const [x0, t0] = current.trail[0]
    const velocity = -((e.clientX - x0) / PACE) / Math.max(0.016, (e.timeStamp - t0) / 1000)
    const goal = Math.max(0, Math.min(last, Math.round(at.get() + velocity * 0.16)))
    focusOn(goal)
    settle(goal, velocity)
  }

  const wish = wishes[front]
  if (!wish) return null
  const when = whenOf(wish)
  return (
    <div className="covers-block">
      <div
        className="covers"
        data-shared="desejos"
        ref={row}
        role="group"
        aria-label="Capas dos desejos"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          run.current?.stop()
          press.current = { x: e.clientX, from: at.get(), moved: false, trail: [[e.clientX, e.timeStamp]] }
        }}
        onPointerMove={(e) => {
          const current = press.current
          if (!current) return
          const dx = e.clientX - current.x
          if (!current.moved) {
            if (Math.abs(dx) < 7) return
            current.moved = true
            e.currentTarget.setPointerCapture(e.pointerId)
          }
          current.trail.push([e.clientX, e.timeStamp])
          if (current.trail.length > 5) current.trail.shift()
          const raw = current.from - dx / PACE
          // nas pontas, resiste como um elástico
          const next = raw < 0 ? raw * 0.35 : raw > last ? last + (raw - last) * 0.35 : raw
          at.set(next)
          focusOn(Math.round(next))
        }}
        onPointerUp={(e) => { if (press.current?.moved) release(e); else { press.current = null; settle(front) } }}
        onPointerCancel={() => { press.current = null; settle(front) }}
        onClickCapture={(e) => { if (swallow.current) { e.preventDefault(); e.stopPropagation() } }}
        onKeyDown={(e) => {
          const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
          if (!step) return
          e.preventDefault()
          const next = Math.max(0, Math.min(last, front + step))
          go(next)
          row.current?.querySelectorAll<HTMLElement>('.cover')[next]?.focus({ preventScroll: true })
        }}
      >
        {wishes.map((w, i) => (
          <button
            key={w.id}
            type="button"
            className={`cover${w.image_url ? ' has-photo' : ''}`}
            tabIndex={i === front ? 0 : -1}
            aria-label={i === front ? `Editar ${w.title}` : `Ver ${w.title}`}
            onClick={() => (i === front ? onOpen(w) : go(i))}
          >
            <WishArt wish={w} />
          </button>
        ))}
      </div>
      <div className="cover-caption" data-rise aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false} custom={direction.current}>
          <motion.div
            key={wish.id}
            custom={direction.current}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: reduced ? 0 : d * 36 }),
              center: { opacity: 1, x: 0 },
              exit: (d: number) => ({ opacity: 0, x: reduced ? 0 : d * -36 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          >
            <strong>{wish.title}</strong>
            <span>{formatBRL(wish.price_cents)}{when ? (when === 'já dá' ? ', já dá para comprar' : `, dá em ${when}`) : ''}</span>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
