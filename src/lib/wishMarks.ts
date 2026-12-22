// O desenho da capa de um desejo sem foto: emoji por dicionário local, como no mercado.
const MARKS: Array<[string, string[]]> = [
  ['💡', ['abajur', 'luminaria', 'lustre', 'lampada', 'pendente']],
  ['☕', ['cafeteira', 'moedor', 'chaleira', 'xicara', 'espresso']],
  ['🛋️', ['sofa', 'poltrona', 'puff', 'chaise']],
  ['🍳', ['panela', 'panelas', 'frigideira', 'fogao', 'cooktop', 'air fryer', 'airfryer', 'forno']],
  ['🪑', ['cadeira', 'cadeiras', 'banqueta', 'banco', 'mesa']],
  ['🛏️', ['cama', 'colchao', 'cabeceira', 'lencol', 'edredom', 'travesseiro']],
  ['📺', ['tv', 'televisao', 'projetor']],
  ['💻', ['notebook', 'macbook', 'computador', 'monitor', 'ipad', 'tablet']],
  ['📱', ['celular', 'iphone', 'telefone']],
  ['🎧', ['fone', 'fones', 'airpods', 'headphone', 'caixa de som', 'soundbar']],
  ['🎮', ['videogame', 'playstation', 'xbox', 'nintendo', 'switch', 'jogo']],
  ['📷', ['camera', 'lente']],
  ['✈️', ['viagem', 'passagem', 'passagens', 'voo']],
  ['🧳', ['mala', 'malas', 'mochila']],
  ['🚲', ['bicicleta', 'bike']],
  ['🚗', ['carro']],
  ['🪴', ['planta', 'plantas', 'vaso', 'jardim']],
  ['🖼️', ['quadro', 'quadros', 'poster', 'moldura']],
  ['🪞', ['espelho']],
  ['📚', ['livro', 'livros', 'estante', 'kindle']],
  ['🧊', ['geladeira', 'freezer', 'frigobar']],
  ['🧺', ['maquina de lavar', 'lava e seca', 'lavadora', 'secadora', 'cesto']],
  ['🧹', ['aspirador', 'robo aspirador', 'vassoura']],
  ['🍽️', ['jantar', 'restaurante', 'pratos', 'talheres', 'lava loucas']],
  ['🍷', ['tacas', 'taca', 'adega', 'vinho']],
  ['👟', ['tenis', 'sapato', 'bota']],
  ['👕', ['camisa', 'camiseta', 'casaco', 'jaqueta', 'vestido', 'roupa']],
  ['⌚', ['relogio', 'apple watch']],
  ['💍', ['anel', 'alianca', 'brinco', 'colar']],
  ['🐈', ['gato', 'arranhador']],
  ['🧶', ['tapete', 'manta', 'almofada', 'cortina']],
]

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const INDEX = MARKS.flatMap(([emoji, words]) => words.map((word) => ({ emoji, word })))
  .sort((a, b) => b.word.length - a.word.length)
  .map(({ emoji, word }) => ({ emoji, word, pattern: new RegExp(`(^|\\W)${word}(\\W|$)`) }))

/** A palavra que aparece primeiro decide: "jogo de panelas" é panela, "mesa de jantar" é mesa. */
export function wishEmoji(title: string): string | null {
  const text = plain(title).replace(/^jogo de /, '')
  let best: { emoji: string; at: number } | null = null
  for (const { emoji, word, pattern } of INDEX) {
    if (!pattern.test(text)) continue
    const at = text.indexOf(word)
    if (!best || at < best.at) best = { emoji, at }
  }
  return best?.emoji ?? null
}
