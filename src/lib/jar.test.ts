import { describe, expect, it } from 'vitest'
import { INNER, MAX_BODIES, radiusFor, settle, spawn, step } from './jar'

describe('pote', () => {
  it('guarda tudo dentro do contorno, vazio ou cheio', () => {
    for (const count of [1, 5, MAX_BODIES + 1]) {
      const r = radiusFor(count)
      const bodies = Array.from({ length: count }, (_, i) => spawn(String(i), '🥛', r, true))
      settle(bodies, r, 400)
      for (const b of bodies) {
        expect(Math.abs(b.x)).toBeLessThanOrEqual(INNER.hx - b.r + 0.5)
        expect(Math.abs(b.y)).toBeLessThanOrEqual(INNER.hy - b.r + 0.5)
      }
    }
  })

  it('quem entra pela boca cai até o fundo e para', () => {
    const r = radiusFor(1)
    const bodies = [spawn('a', '🍞', r)]
    settle(bodies, r, 300)
    expect(bodies[0].entering).toBe(false)
    expect(bodies[0].y).toBeCloseTo(INNER.hy - r, 0)
    expect(step(bodies, r)).toBeLessThan(0.1)
  })
})
