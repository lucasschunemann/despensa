// O líquido do pote: uma fileira de colunas ligadas por molas. Medidas de jar.ts, origem no centro,
// y para baixo. `height` é o desvio de cada coluna em relação ao nível.
import { INNER } from './jar'

export const COLUMNS = 30
const TENSION = 0.016
const SPREAD = 0.24
const DAMP = 0.968

export interface Liquid {
  /** nível atual, de 0 (vazio) a 1 (cheio) */
  level: number
  rise: number
  height: Float32Array
  speed: Float32Array
}

export const createLiquid = (level: number): Liquid => ({
  level, rise: 0, height: new Float32Array(COLUMNS), speed: new Float32Array(COLUMNS),
})

/** Quanto do pote enche para um progresso: sempre sobra um fundo, e cheio não chega à tampa. */
export const levelFor = (progress: number) => 0.09 + 0.75 * Math.max(0, Math.min(1, progress))

const columnAt = (x: number) => Math.max(0, Math.min(COLUMNS - 1, ((x + INNER.hx) / (INNER.hx * 2)) * (COLUMNS - 1)))

/** Altura (y) da superfície em um ponto do pote. */
export function surfaceAt(liquid: Liquid, x: number): number {
  const at = columnAt(x)
  const i = Math.min(COLUMNS - 2, Math.floor(at))
  const mix = at - i
  return INNER.hy - liquid.level * INNER.hy * 2 + liquid.height[i] * (1 - mix) + liquid.height[i + 1] * mix
}

/** Alguma coisa caiu em x com esta força. */
export function splash(liquid: Liquid, x: number, force: number) {
  const at = columnAt(x)
  for (let i = 0; i < COLUMNS; i++) liquid.speed[i] += force * Math.exp(-((i - at) ** 2) / 6)
}

/** O pote foi empurrado: o líquido sobe de um lado e desce do outro. */
export function slosh(liquid: Liquid, force: number) {
  for (let i = 0; i < COLUMNS; i++) liquid.speed[i] += force * ((i / (COLUMNS - 1)) * 2 - 1)
}

/** Um quadro. Devolve quanto ainda se mexe. */
export function flowStep(liquid: Liquid, target: number): number {
  const { height, speed } = liquid
  liquid.rise = liquid.rise * 0.88 + (target - liquid.level) * 0.012
  liquid.level += liquid.rise
  let motion = Math.abs(target - liquid.level) * 120
  for (let i = 0; i < COLUMNS; i++) {
    const left = height[Math.max(0, i - 1)]
    const right = height[Math.min(COLUMNS - 1, i + 1)]
    speed[i] = (speed[i] + SPREAD * (left + right - 2 * height[i]) - TENSION * height[i]) * DAMP
  }
  for (let i = 0; i < COLUMNS; i++) {
    height[i] = Math.max(-60, Math.min(60, height[i] + speed[i]))
    motion = Math.max(motion, Math.abs(height[i]) * 0.5, Math.abs(speed[i]) * 4)
  }
  return motion
}
