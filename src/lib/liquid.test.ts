import { describe, expect, it } from 'vitest'
import { INNER, spawn, step } from './jar'
import { createLiquid, flowStep, levelFor, slosh, splash, surfaceAt } from './liquid'

describe('líquido do pote', () => {
  it('sobe até o nível pedido e para', () => {
    const liquid = createLiquid(levelFor(0))
    let motion = 1
    for (let i = 0; i < 900; i++) motion = flowStep(liquid, levelFor(1))
    expect(liquid.level).toBeCloseTo(levelFor(1), 2)
    expect(motion).toBeLessThan(0.12)
  })

  it('uma queda forte faz onda, mas ela se acalma', () => {
    const liquid = createLiquid(0.5)
    splash(liquid, 20, 14)
    slosh(liquid, 8)
    for (let i = 0; i < 12; i++) flowStep(liquid, 0.5)
    expect(Math.max(...liquid.height)).toBeGreaterThan(1)
    for (let i = 0; i < 900; i++) flowStep(liquid, 0.5)
    expect(Math.max(...liquid.height.map(Math.abs))).toBeLessThan(0.3)
  })

  it('o que cai no líquido boia perto da superfície', () => {
    const liquid = createLiquid(0.6)
    const body = spawn('a', '🍅', 25)
    for (let i = 0; i < 900; i++) step([body], 25, (x) => surfaceAt(liquid, x))
    const surface = surfaceAt(liquid, 0)
    expect(Math.abs(body.y - surface)).toBeLessThan(25)
    expect(body.y).toBeLessThan(INNER.hy - 40)
  })
})
