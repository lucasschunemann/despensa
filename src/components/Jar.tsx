import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ART } from '../lib/brand'
import { INNER, JAR_STROKE, MAX_BODIES, radiusFor, settle, spawn, step, type Body } from '../lib/jar'
import { sound } from '../lib/sound'

export interface JarItem {
  id: string
  emoji: string
}

const { jar, green } = { jar: ART.jar, green: ART.green }
const WIDTH = jar.w + JAR_STROKE
const HEIGHT = jar.h + JAR_STROKE
const LEFT = jar.x
const RIGHT = jar.x + jar.w
const TOP = jar.y
const BOTTOM = jar.y + jar.h
const R = jar.r
const LID = `M${LEFT} ${TOP + R}A${R} ${R} 0 0 1 ${LEFT + R} ${TOP}H${RIGHT - R}A${R} ${R} 0 0 1 ${RIGHT} ${TOP + R}`
const GLASS = `M${LEFT} ${TOP + R}V${BOTTOM - R}A${R} ${R} 0 0 0 ${LEFT + R} ${BOTTOM}H${RIGHT - R}A${R} ${R} 0 0 0 ${RIGHT} ${BOTTOM - R}V${TOP + R}`
const DOT = 'ponto'
const FLIGHT_MS = 430
const EM = 40

// Onde cada coisa parou. O pote do início e o do mercado são o mesmo: trocar de tela não sacode.
const resting = new Map<string, Body>()
let introduced = false

/**
 * O ícone do app com o conteúdo de verdade: o ponto verde e o que já foi pego. A tampa abre
 * quando algo entra ou sai.
 */
export function Jar({ items, size, full = false, quiet = false }: { items: JarItem[]; size: number; full?: boolean; quiet?: boolean }) {
  const reduced = useReducedMotion()
  const k = size / WIDTH
  const wanted = items.slice(-MAX_BODIES)
  const radius = useRef(0)
  radius.current = radiusFor(wanted.length + 1)
  const bodies = useRef<Body[]>([])
  const nodes = useRef(new Map<string, HTMLSpanElement>())
  const frame = useRef(0)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const known = useRef<Set<string> | null>(null)
  const scale = useRef(k)
  scale.current = k
  const [, redraw] = useState(0)
  const [open, setOpen] = useState(false)

  const paint = useCallback(() => {
    for (const b of bodies.current) {
      const node = nodes.current.get(b.id)
      if (!node) continue
      const s = scale.current
      node.style.transform = `translate3d(${(b.x * s).toFixed(2)}px, ${(b.y * s).toFixed(2)}px, 0) translate(-50%, -50%) rotate(${b.angle.toFixed(3)}rad) scale(${((b.r * 2 * s) / EM).toFixed(4)})`
      node.style.opacity = b.leaving ? String(Math.max(0, 1 + (b.y + INNER.hy) / 110)) : '1'
    }
  }, [])

  const remember = useCallback(() => {
    if (quiet) return
    for (const b of bodies.current) if (!b.leaving && !b.entering) resting.set(b.id, { ...b, px: b.x, py: b.y })
  }, [quiet])

  const wake = useCallback(() => {
    if (frame.current) return
    let last = performance.now()
    let owed = 0
    let still = 0
    const tick = (now: number) => {
      // passo fixo: mesma queda numa tela de 60 ou de 120 Hz
      owed = Math.min(50, owed + now - last)
      last = now
      while (owed >= 1000 / 60) {
        owed -= 1000 / 60
        still = step(bodies.current, radius.current) < 0.12 ? still + 1 : 0
      }
      const before = bodies.current.length
      bodies.current = bodies.current.filter((b) => !b.leaving || b.y > -INNER.hy - 110)
      if (bodies.current.length !== before) redraw((n) => n + 1)
      paint()
      if (still > 24) { frame.current = 0; remember() } else frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }, [paint, remember])

  const later = useCallback((ms: number, run: () => void) => {
    const timer = setTimeout(() => { timers.current.delete(timer); run() }, ms)
    timers.current.add(timer)
  }, [])

  const key = wanted.map((item) => item.id).join()
  useLayoutEffect(() => {
    const ids = new Set(wanted.map((item) => item.id))
    if (!known.current) {
      const fall = !introduced && !reduced && !quiet
      if (!quiet) introduced = true
      const all: Array<{ id: string; emoji: string | null }> = [{ id: DOT, emoji: null }, ...wanted]
      bodies.current = all.map(({ id, emoji }) => {
        const saved = quiet ? undefined : resting.get(id)
        return saved ? { ...saved, entering: false, leaving: false } : spawn(id, emoji, radius.current, true)
      })
      if (!fall) { settle(bodies.current, radius.current); remember() }
      known.current = ids
      redraw((n) => n + 1)
      if (fall) wake()
      return
    }
    const added = wanted.filter((item) => !known.current!.has(item.id))
    const removed = [...known.current].filter((id) => !ids.has(id))
    known.current = ids
    if (!added.length && !removed.length) return

    if (reduced) {
      bodies.current = bodies.current.filter((b) => !removed.includes(b.id))
      for (const item of added) bodies.current.push(spawn(item.id, item.emoji, radius.current, true))
      settle(bodies.current, radius.current)
      redraw((n) => n + 1)
      return
    }

    setOpen(true)
    later(FLIGHT_MS + 420, () => setOpen(false))
    for (const b of bodies.current) {
      if (!removed.includes(b.id)) continue
      b.leaving = true
      b.px = b.x - (Math.random() - 0.5) * 5
      b.py = b.y + 13 + Math.random() * 6
    }
    // o item chega voando da lista; só então cai pela boca do pote
    added.forEach((item, i) => later(FLIGHT_MS + i * 70, () => {
      if (!known.current?.has(item.id) || bodies.current.some((b) => b.id === item.id && !b.leaving)) return
      bodies.current = [...bodies.current.filter((b) => b.id !== item.id), spawn(item.id, item.emoji, radius.current)]
      if (!quiet) later(170, () => sound.drop())
      redraw((n) => n + 1)
      wake()
    }))
    wake()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced])

  useLayoutEffect(paint)

  useEffect(() => {
    const pending = timers.current
    return () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      pending.forEach(clearTimeout)
      pending.clear()
      known.current = null
    }
  }, [])

  /** Um toque no pote joga tudo um pouco para cima. */
  const poke = () => {
    if (reduced) return
    for (const b of bodies.current) {
      if (b.leaving || b.entering) continue
      b.py = b.y + 5 + Math.random() * 4
      b.px = b.x + (Math.random() - 0.5) * 7
    }
    wake()
  }

  return (
    <motion.div
      className="jar"
      data-jar=""
      style={{ width: size, height: HEIGHT * k }}
      onPointerDown={poke}
      animate={full && !reduced ? { scaleY: [1, 0.93, 1.04, 1], scaleX: [1, 1.05, 0.98, 1] } : { scaleY: 1, scaleX: 1 }}
      transition={{ duration: 0.55, delay: full ? 0.95 : 0, ease: 'easeOut' }}
      aria-hidden
    >
      <div className="jar-content">
        {bodies.current.map((b) => (
          <span
            key={b.id}
            className={b.emoji ? 'jar-item' : 'jar-item jar-dot'}
            style={b.emoji ? undefined : { background: green }}
            ref={(node) => { if (node) nodes.current.set(b.id, node); else nodes.current.delete(b.id) }}
          >
            {b.emoji}
          </span>
        ))}
      </div>
      <svg viewBox={`${LEFT - JAR_STROKE / 2} ${TOP - JAR_STROKE / 2} ${WIDTH} ${HEIGHT}`} width={size} height={HEIGHT * k} fill="none" stroke="currentColor" strokeWidth={JAR_STROKE} strokeLinecap="round">
        <path d={GLASS} />
        <motion.path
          d={LID}
          style={{ originX: 1, originY: 1 }}
          initial={false}
          animate={open ? { rotate: 36, y: -3 } : { rotate: 0, y: 0 }}
          transition={reduced ? { duration: 0 } : open ? { type: 'spring', stiffness: 420, damping: 24 } : { type: 'spring', stiffness: 620, damping: 22 }}
        />
      </svg>
    </motion.div>
  )
}

/** O emoji sai da linha e voa em arco até a boca do pote. Dura o mesmo que a tampa espera. */
export function flyToJar(emoji: string, from: Element | null) {
  if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const start = from.getBoundingClientRect()
  const target = document.querySelector('[data-layer]:not([inert]) [data-jar]')?.getBoundingClientRect()
  if (!target) return
  const x0 = start.left + start.width / 2
  const y0 = start.top + start.height / 2
  const x1 = target.left + target.width / 2
  const y1 = Math.max(24, target.top - 12)
  const peak = Math.min(y0, y1) - 46
  const node = document.createElement('span')
  node.className = 'flight'
  node.textContent = emoji
  node.setAttribute('aria-hidden', 'true')
  document.body.append(node)
  const frames = Array.from({ length: 21 }, (_, i) => {
    const t = i / 20
    const x = x0 + (x1 - x0) * t
    // curva quadrática passando pelo ponto alto
    const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * peak + t ** 2 * y1
    return { transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${1 + 0.35 * Math.sin(Math.PI * t) - 0.2 * t}) rotate(${(x1 > x0 ? 1 : -1) * 24 * Math.sin(Math.PI * t)}deg)` }
  })
  node.animate(frames, { duration: FLIGHT_MS, easing: 'cubic-bezier(0.4, 0, 0.7, 1)' }).finished.finally(() => node.remove())
}
