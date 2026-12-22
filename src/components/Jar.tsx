import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ART } from '../lib/brand'
import { INNER, JAR_STROKE, MAX_BODIES, radiusFor, settle, spawn, step, type Body } from '../lib/jar'
import { COLUMNS, createLiquid, flowStep, levelFor, slosh, splash, surfaceAt, type Liquid } from '../lib/liquid'
import { sound } from '../lib/sound'
import { stir } from './Field'

export interface JarItem {
  id: string
  emoji: string
}

const { jar } = ART
const WIDTH = jar.w + JAR_STROKE
const HEIGHT = jar.h + JAR_STROKE
const LEFT = jar.x
const RIGHT = jar.x + jar.w
const TOP = jar.y
const BOTTOM = jar.y + jar.h
const R = jar.r
const LID = `M${LEFT} ${TOP + R}A${R} ${R} 0 0 1 ${LEFT + R} ${TOP}H${RIGHT - R}A${R} ${R} 0 0 1 ${RIGHT} ${TOP + R}`
const GLASS = `M${LEFT} ${TOP + R}V${BOTTOM - R}A${R} ${R} 0 0 0 ${LEFT + R} ${BOTTOM}H${RIGHT - R}A${R} ${R} 0 0 0 ${RIGHT} ${BOTTOM - R}V${TOP + R}`
const FLIGHT_MS = 430
const EM = 40
/** espaço para os respingos acima da boca */
const HEADROOM = 60

interface Drop { x: number; y: number; vx: number; vy: number; r: number; bubble: boolean }

// Onde cada coisa parou e até onde o líquido ia. O pote do início e o do mercado são o mesmo.
const resting = new Map<string, Body>()
let kept: number | null = null
let introduced = false

/**
 * O pote do ícone, em vidro. O líquido sobe com o progresso da compra; o que foi pego cai pela boca,
 * espirra e boia. A tampa abre quando algo entra ou sai.
 */
export function Jar({ items, size, progress, full = false, quiet = false }: { items: JarItem[]; size: number; progress: number; full?: boolean; quiet?: boolean }) {
  const reduced = useReducedMotion()
  const k = size / WIDTH
  const wanted = items.slice(-MAX_BODIES)
  const radius = useRef(0)
  radius.current = radiusFor(wanted.length + 1)
  const target = useRef(0)
  target.current = levelFor(progress)
  const liquid = useRef<Liquid | null>(null)
  const drops = useRef<Drop[]>([])
  const wet = useRef(new Set<string>())
  const bodies = useRef<Body[]>([])
  const nodes = useRef(new Map<string, HTMLSpanElement>())
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const frame = useRef(0)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const known = useRef<Set<string> | null>(null)
  const scale = useRef(k)
  scale.current = k
  const [, redraw] = useState(0)
  const [open, setOpen] = useState(false)

  const paint = useCallback(() => {
    const s = scale.current
    for (const b of bodies.current) {
      const node = nodes.current.get(b.id)
      if (!node) continue
      node.style.transform = `translate3d(${(b.x * s).toFixed(2)}px, ${(b.y * s).toFixed(2)}px, 0) translate(-50%, -50%) rotate(${b.angle.toFixed(3)}rad) scale(${((b.r * 2 * s) / EM).toFixed(4)})`
      node.style.opacity = b.leaving ? String(Math.max(0, 1 + (b.y + INNER.hy) / 110)) : '1'
    }
    if (canvas.current && liquid.current) pour(canvas.current, liquid.current, drops.current, s)
  }, [])

  const remember = useCallback(() => {
    if (quiet) return
    kept = liquid.current?.level ?? null
    for (const b of bodies.current) if (!b.leaving && !b.entering) resting.set(b.id, { ...b, px: b.x, py: b.y })
  }, [quiet])

  const wake = useCallback(() => {
    if (frame.current) return
    let last = performance.now()
    let owed = 0
    let calm = 0
    const tick = (now: number) => {
      const water = liquid.current!
      const surface = (x: number) => surfaceAt(water, x)
      // passo fixo: mesma queda numa tela de 60 ou de 120 Hz
      owed = Math.min(50, owed + now - last)
      last = now
      while (owed >= 1000 / 60) {
        owed -= 1000 / 60
        const flowing = flowStep(water, target.current)
        const moving = step(bodies.current, radius.current, surface)
        for (const b of bodies.current) {
          const under = b.y + b.r * 0.5 > surface(b.x)
          if (under && !wet.current.has(b.id)) {
            wet.current.add(b.id)
            const force = Math.min(15, b.y - b.py)
            if (force > 3 && !b.leaving) {
              splash(water, b.x, force * 0.9)
              for (let i = 0; i < 9; i++) drops.current.push({ x: b.x + (Math.random() - 0.5) * b.r, y: surface(b.x), vx: (Math.random() - 0.5) * 5, vy: -force * (0.25 + Math.random() * 0.45), r: 1.8 + Math.random() * 3.4, bubble: false })
              for (let i = 0; i < 7; i++) drops.current.push({ x: b.x + (Math.random() - 0.5) * b.r * 1.6, y: surface(b.x) + 20 + Math.random() * 46, vx: 0, vy: -0.5 - Math.random() * 0.9, r: 1.5 + Math.random() * 3, bubble: true })
            }
          } else if (!under && b.y + b.r < surface(b.x)) wet.current.delete(b.id)
        }
        drops.current = drops.current.filter((d) => {
          d.x += d.vx + (d.bubble ? Math.sin(d.y * 0.2) * 0.3 : 0)
          d.x = Math.max(6 - INNER.hx, Math.min(INNER.hx - 6, d.x))
          d.y += d.vy
          if (!d.bubble) d.vy += 0.42
          return d.bubble ? d.y > surface(d.x) + d.r : d.vy < 0 || d.y < surface(d.x)
        })
        calm = moving < 0.12 && flowing < 0.12 && !drops.current.length ? calm + 1 : 0
      }
      const before = bodies.current.length
      bodies.current = bodies.current.filter((b) => !b.leaving || b.y > -INNER.hy - 110)
      if (bodies.current.length !== before) redraw((n) => n + 1)
      if (!quiet) kept = water.level
      paint()
      if (calm > 24) { frame.current = 0; remember() } else frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }, [paint, remember, quiet])

  const later = useCallback((ms: number, run: () => void) => {
    const timer = setTimeout(() => { timers.current.delete(timer); run() }, ms)
    timers.current.add(timer)
  }, [])

  const key = wanted.map((item) => item.id).join()
  useLayoutEffect(() => {
    const ids = new Set(wanted.map((item) => item.id))
    if (!known.current) {
      const first = !introduced && !reduced && !quiet
      if (!quiet) introduced = true
      const start = reduced ? target.current : quiet ? levelFor(0) : first ? 0 : kept ?? target.current
      liquid.current = createLiquid(start)
      const surface = (x: number) => surfaceAt(liquid.current!, x)
      bodies.current = wanted.map(({ id, emoji }) => {
        const saved = quiet ? undefined : resting.get(id)
        return saved ? { ...saved, entering: false, leaving: false } : spawn(id, emoji, radius.current, true)
      })
      if (!first) settle(bodies.current, radius.current, 320, surface)
      wet.current = new Set(first ? [] : ids)
      known.current = ids
      redraw((n) => n + 1)
      if (reduced) return
      // chegou de outra tela: o líquido ainda balança da viagem
      if (!first) slosh(liquid.current, 3.4)
      wake()
      return
    }
    const added = wanted.filter((item) => !known.current!.has(item.id))
    const removed = [...known.current].filter((id) => !ids.has(id))
    known.current = ids
    if (!added.length && !removed.length) return

    if (reduced) {
      liquid.current!.level = target.current
      bodies.current = bodies.current.filter((b) => !removed.includes(b.id))
      for (const item of added) bodies.current.push(spawn(item.id, item.emoji, radius.current, true))
      settle(bodies.current, radius.current, 320, (x) => surfaceAt(liquid.current!, x))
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
      wet.current.delete(item.id)
      bodies.current = [...bodies.current.filter((b) => b.id !== item.id), spawn(item.id, item.emoji, radius.current)]
      if (!quiet) later(170, () => { sound.drop(); stir(0.35, root.current) })
      redraw((n) => n + 1)
      wake()
    }))
    wake()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced])

  // o nível muda também quando a lista cresce, sem nada entrar no pote
  useEffect(() => {
    if (!liquid.current) return
    if (reduced) { liquid.current.level = target.current; paint() } else wake()
  }, [progress, reduced, paint, wake])

  useLayoutEffect(paint)

  useEffect(() => {
    if (full) { const timer = setTimeout(() => stir(0.9, root.current), 950); return () => clearTimeout(timer) }
  }, [full])

  useEffect(() => {
    const pending = timers.current
    return () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      pending.forEach(clearTimeout)
      pending.clear()
      known.current = null
    }
  }, [quiet])

  /** Um toque no pote sacode tudo. */
  const poke = () => {
    if (reduced || !liquid.current) return
    slosh(liquid.current, Math.random() < 0.5 ? 6 : -6)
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
      ref={root}
      style={{ width: size, height: HEIGHT * k }}
      onPointerDown={poke}
      animate={full && !reduced ? { scaleY: [1, 0.93, 1.04, 1], scaleX: [1, 1.05, 0.98, 1] } : { scaleY: 1, scaleX: 1 }}
      transition={{ duration: 0.55, delay: full ? 0.95 : 0, ease: 'easeOut' }}
      aria-hidden
    >
      <div className="jar-content">
        {bodies.current.map((b) => (
          <span key={b.id} className="jar-item" ref={(node) => { if (node) nodes.current.set(b.id, node); else nodes.current.delete(b.id) }}>
            {b.emoji}
          </span>
        ))}
      </div>
      <canvas ref={canvas} className="jar-liquid" style={{ width: size, height: (HEIGHT + HEADROOM) * k, top: -HEADROOM * k }} />
      <svg viewBox={`${LEFT - JAR_STROKE / 2} ${TOP - JAR_STROKE / 2} ${WIDTH} ${HEIGHT}`} width={size} height={HEIGHT * k} fill="none" strokeLinecap="round">
        <rect x={LEFT} y={TOP} width={jar.w} height={jar.h} rx={R} fill="#fff" fillOpacity="0.07" />
        <path d={`M${LEFT + 21} ${TOP + 54}V${BOTTOM - 62}`} stroke="#fff" strokeOpacity="0.34" strokeWidth="7" />
        <path d={`M${LEFT + 21} ${BOTTOM - 46}v3`} stroke="#fff" strokeOpacity="0.34" strokeWidth="7" />
        <path d={GLASS} stroke="currentColor" strokeWidth={JAR_STROKE * 0.6} />
        <motion.path
          d={LID}
          stroke="currentColor"
          strokeWidth={JAR_STROKE * 0.6}
          style={{ originX: 1, originY: 1 }}
          initial={false}
          animate={open ? { rotate: 27, y: -2 } : { rotate: 0, y: 0 }}
          transition={reduced ? { duration: 0 } : open ? { type: 'spring', stiffness: 420, damping: 24 } : { type: 'spring', stiffness: 620, damping: 22 }}
        />
      </svg>
    </motion.div>
  )
}

function pour(canvas: HTMLCanvasElement, liquid: Liquid, drops: Drop[], s: number) {
  const c = canvas.getContext?.('2d')
  if (!c) return
  const dpr = Math.min(3, window.devicePixelRatio || 1)
  const w = Math.round(WIDTH * s * dpr)
  const h = Math.round((HEIGHT + HEADROOM) * s * dpr)
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, w, h)
  // daqui em diante, as medidas são as da física: origem no centro do pote
  c.setTransform(s * dpr, 0, 0, s * dpr, w / 2, (HEIGHT / 2 + HEADROOM) * s * dpr)
  const { hx, hy, corner } = INNER
  const top = hy - liquid.level * hy * 2

  c.fillStyle = '#ff6f90'
  for (const d of drops) if (!d.bubble) { c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill() }

  c.save()
  c.beginPath()
  c.roundRect(-hx - 1, -hy - 1, hx * 2 + 2, hy * 2 + 2, corner)
  c.clip()
  const wave = (phase: number, lift: number) => {
    c.beginPath()
    c.moveTo(-hx - 2, hy + 2)
    for (let i = 0; i < COLUMNS; i++) c.lineTo(-hx - 2 + ((hx * 2 + 4) * i) / (COLUMNS - 1), top + lift + liquid.height[phase ? COLUMNS - 1 - i : i] * (phase ? 0.6 : 1))
    c.lineTo(hx + 2, hy + 2)
    c.closePath()
  }
  // a parede de trás da superfície aparece um pouco acima da frente
  wave(1, -5)
  c.fillStyle = 'rgba(255, 158, 180, 0.42)'
  c.fill()
  const body = c.createLinearGradient(0, top, 0, hy)
  body.addColorStop(0, 'rgba(255, 88, 126, 0.7)')
  body.addColorStop(0.55, 'rgba(226, 36, 88, 0.78)')
  body.addColorStop(1, 'rgba(168, 12, 60, 0.88)')
  wave(0, 0)
  c.fillStyle = body
  c.fill()
  c.strokeStyle = 'rgba(255, 214, 224, 0.75)'
  c.lineWidth = 2
  c.stroke()
  c.fillStyle = 'rgba(255, 226, 233, 0.6)'
  for (const d of drops) if (d.bubble) { c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill() }
  c.restore()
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
