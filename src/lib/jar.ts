// Física do pote: círculos com peso dentro do contorno do ícone (medidas de brand.ts, origem no
// centro). Verlet: a velocidade é a diferença entre a posição atual e a anterior, então nada
// explode quando o pote enche.
import { ART } from './brand'

export const JAR_STROKE = 14
export const INNER = {
  hx: (ART.jar.w - JAR_STROKE) / 2,
  hy: (ART.jar.h - JAR_STROKE) / 2,
  corner: ART.jar.r - JAR_STROKE / 2,
}
export const MAX_BODIES = 28
const GRAVITY = 0.42
const DRAG = 0.985
/** empuxo do líquido: acima de 1, as coisas boiam */
const LIFT = 1.7

export interface Body {
  id: string
  emoji: string | null
  x: number
  y: number
  px: number
  py: number
  r: number
  angle: number
  /** ainda passando pela boca do pote */
  entering: boolean
  /** saindo por cima: não esbarra em mais nada */
  leaving: boolean
}

/** Quanto mais coisa, menor cada uma: o pote nunca transborda. */
export function radiusFor(count: number): number {
  const area = INNER.hx * INNER.hy * 4 * 0.5
  return Math.max(12, Math.min(27, Math.sqrt(area / (Math.max(1, count) * Math.PI))))
}

export function spawn(id: string, emoji: string | null, r: number, inside = false): Body {
  const x = (Math.random() - 0.5) * 40
  const y = inside ? -INNER.hy + r + Math.random() * INNER.hy : -INNER.hy - r - 6
  return { id, emoji, x, y, px: x - (Math.random() - 0.5) * 2, py: y - (inside ? 0 : 6), r, angle: 0, entering: !inside, leaving: false }
}

function contain(b: Body) {
  const ix = INNER.hx - INNER.corner
  const iy = INNER.hy - INNER.corner
  if (b.entering) {
    if (b.y > -INNER.hy + b.r + 2) b.entering = false
    else {
      const limit = INNER.hx - b.r - 8
      b.x = Math.max(-limit, Math.min(limit, b.x))
      return
    }
  }
  // o ponto mais próximo do "miolo" reto; passou do raio do canto, volta para dentro
  const cx = Math.max(-ix, Math.min(ix, b.x))
  const cy = Math.max(-iy, Math.min(iy, b.y))
  const dx = b.x - cx
  const dy = b.y - cy
  const distance = Math.hypot(dx, dy)
  const room = INNER.corner - b.r
  if (distance <= room || distance === 0) return
  b.x = cx + (dx / distance) * room
  b.y = cy + (dy / distance) * room
  // atrito da parede
  b.px += (b.x - b.px) * 0.06
}

/** Um quadro (1/60 s). Devolve o maior deslocamento: perto de zero, o pote está parado. */
export function step(bodies: Body[], radius: number, surface?: (x: number) => number): number {
  for (const b of bodies) {
    // fração mergulhada: empurra para cima e freia
    const wet = surface && !b.leaving ? Math.max(0, Math.min(1, (b.y + b.r - surface(b.x)) / (2 * b.r))) : 0
    const drag = DRAG * (1 - 0.075 * wet)
    const vx = (b.x - b.px) * drag
    const vy = (b.y - b.py) * drag - GRAVITY * LIFT * wet
    b.px = b.x
    b.py = b.y
    b.x += vx
    b.y += vy + (b.leaving ? 0 : GRAVITY)
    b.r += (radius - b.r) * 0.12
  }
  const solid = bodies.filter((b) => !b.leaving)
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < solid.length; i++) {
      for (let j = i + 1; j < solid.length; j++) {
        const a = solid[i]
        const b = solid[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const distance = Math.hypot(dx, dy) || 0.01
        const overlap = a.r + b.r - distance
        if (overlap <= 0) continue
        const nx = (dx / distance) * overlap * 0.5
        const ny = (dy / distance) * overlap * 0.5
        a.x -= nx
        a.y -= ny
        b.x += nx
        b.y += ny
      }
    }
    for (const b of solid) contain(b)
  }
  let motion = 0
  for (const b of bodies) {
    b.angle += ((b.x - b.px) / b.r) * 0.8
    motion = Math.max(motion, Math.hypot(b.x - b.px, b.y - b.py))
  }
  return motion
}

export const settle = (bodies: Body[], radius: number, steps = 320, surface?: (x: number) => number) => {
  for (let i = 0; i < steps; i++) step(bodies, radius, surface)
}
