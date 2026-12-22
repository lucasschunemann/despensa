import { describe, expect, it } from 'vitest'
import { wishEmoji } from './wishMarks'

describe('capa do desejo', () => {
  it('encontra o emoji sem depender de acento', () => {
    expect(wishEmoji('Luminária de chão')).toBe('💡')
    expect(wishEmoji('Poltrona de leitura')).toBe('🛋️')
  })
  it('a primeira palavra decide', () => {
    expect(wishEmoji('Jogo de panelas')).toBe('🍳')
    expect(wishEmoji('Mesa de jantar')).toBe('🪑')
  })
  it('não força um desenho quando não conhece', () => {
    expect(wishEmoji('Curso de cerâmica')).toBeNull()
  })
})
