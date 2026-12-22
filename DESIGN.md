# despensa: sistema visual (22/12/2026)

Pedido do Lucas: redesign no estilo Apple, com vermelho burgundy como cor principal e muito movimento. Mantém os objetos vivos da versão de 20/12 (pote, régua do mês, quanto guardar) e troca o chão: em vez de branco com verde, vinho atrás e papel na frente.

## Vinho e papel
- **O vinho** (`Field.tsx`) é um fundo só, atrás do app inteiro. É um shader WebGL em resolução baixa. `stir(força, elemento)` mexe o fundo; com um elemento, uma onda de luz sai dele. Corre depois de um gesto e para sozinho em alguns segundos, para poupar bateria. Sem WebGL, fica um degradê do CSS.
- **O papel** (`.paper`) é a folha clara de cada módulo, com cantos de 34px. Ao rolar, sobe por cima do vinho, e o que está no vinho recua. O início não tem folha: é todo vinho (`bare` no `Screen`).
- O que fica sobre o vinho usa a classe `on-wine`, que redefine os tokens (letra branca, preenchimento translúcido, botão branco). Não escrever cor à mão ali.

## Cor
- `--wine` fundo, `--accent` texto e ícone de ação, `--action` botão cheio e marca feita. No escuro, a folha é preta e o vinho escurece.
- **Atraso é laranja** (`--late`) e **apagar é vermelho vivo** (`--danger`): nenhum dos dois pode se confundir com o vinho. Verde só no ponto de quem está com o app aberto.
- SF Pro (fonte do sistema), Inter onde não houver. Título 40/700, número principal até 54/700, contador do início até 136/700, item 18/500, apoio 15, legenda 13.
- Textos em caixa baixa. Margem única `--gutter` (20px, 28px no tablet).

## Um objeto por módulo
- **Mercado: o pote** (`Jar.tsx`, `src/lib/jar.ts`, `src/lib/liquid.ts`). Vidro com líquido; o nível é o progresso da compra. Pegar faz o emoji voar, a tampa abrir, o item cair, espirrar e boiar. Finalizar esvazia. Tocar no pote sacode.
- **Contas: a régua do mês** (`MonthStrip.tsx`). Um traço por dia: branco a vencer, laranja atrasada, apagado paga. Os traços perto do dedo crescem como no Dock do Mac, e o valor mostra quanto vence até ali.
- **Desejos: as capas** (`Covers.tsx`). Cover Flow com reflexo. Arrastar passa, tocar numa de lado traz para o meio, tocar na do meio edita. Sem foto, a capa usa um emoji do dicionário local (`src/lib/wishMarks.ts`). Abaixo, o controle de quanto guardar rearruma a fila enquanto o dedo arrasta e só grava ao soltar.
- **Início**: contador grande e o pote; contas e desejos em dois painéis; campo de adicionar embaixo.

## Menu de vidro
`TabBar.tsx`, tokens `--glass` e `--lens`.
- Cápsula flutuante no celular, barra lateral sobre o vinho a partir de 900px. No início o vidro é escuro; nos módulos, claro.
- A lente é uma segunda cópia das abas, colorida e ampliada. Desliza com mola, estica com a velocidade e pode ser arrastada até outra aba; a tela só troca ao soltar.
- Descendo a lista, a barra encolhe e perde os nomes; subindo, volta.
- Reduzir Transparência deixa tudo sólido.

## Movimento
- **Troca de tela** (`Stage.tsx`): do início para um módulo, a folha sobe e o objeto dele voa do painel até o lugar novo; na volta, o caminho inverso. O objeto é marcado com `data-shared="<módulo>"` nas duas telas, e o que entra em sequência com `data-rise`. Entre módulos, o conteúdo entra do lado da aba e a folha escorrega até a nova altura. Trocar no meio interrompe a animação anterior.
- **Folhas** flutuam a 8px das bordas e empurram o app para trás no celular.
- **Algarismos** rolam um a um (`Digits.tsx`), contados da direita.
- Tudo responde a um gesto. Ao abrir, só o vinho se acomoda e o pote enche.
- Reduzir Movimento: vinho parado, sem voo nem queda; o estado final aparece direto.

## Estrutura e gestos
- `Screen` (`hero` vai no vinho, `children` no papel), `SwipeRow`, `Sheet`, `Composer`, `Dock` em `src/components/ui.tsx`.
- Direita: pegar, pagar, realizar. Esquerda: apagar, sempre com desfazer. Arrastar nunca vira toque no que estava embaixo do dedo.
- Tocar no círculo conclui; tocar na linha abre a edição, com a mesma gramática do campo.
- Em tela baixa (até 740px), régua e capas encolhem: a primeira conta precisa aparecer acima do campo.

## Acessibilidade
Foco visível, fundo inert sob folhas, Escape fecha, retorno do foco ao gatilho. Régua, capas e controle funcionam pelo teclado. O pote é decorativo para leitores de tela; o progresso é lido em "Itens no carrinho". A tela que está saindo fica inert.

## Ícone
Desenho do Lucas: um pote visto de frente, contorno preto `#161616` com cantos arredondados e um ponto verde `#3E9E68`, sobre papel `#FAFAF7`. A geometria fica em `src/lib/brand.ts` e em `scripts/icons.mjs` (tela de 560), e `node scripts/icons.mjs` gera tudo, do jeito que a Apple entrega:
- **iPhone e iPad** (`apple-touch-icon.png`, 180px): quadrado cheio e opaco; o sistema recorta os cantos.
- **Mac e computador** (`icon-192/512.png`): grade do macOS, corpo de 824 em 1024 no formato contínuo da Apple, com sombra suave.
- **Android** (`maskable-512.png`, `icon-1024.png`): quadrado cheio; o desenho cabe na zona segura.
- **Aba do navegador** (`favicon.svg`, 32 e 48px): ícone recortado, com o desenho um pouco maior para ler pequeno.
- **Safari** (`mask-icon.svg`): só o desenho, em uma cor.
Dentro do app, `Mark` (o desenho na cor do texto, com o ponto no tom do app) aparece na tela de entrar, no carregamento e na barra lateral. `AppIcon` é o ícone recortado, para quando for preciso mostrar o ícone inteiro.
