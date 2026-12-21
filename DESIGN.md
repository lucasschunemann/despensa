# despensa: sistema visual (20/12/2026)

Pedido do Lucas: refazer o app como se a Apple o tivesse desenhado, com bastante movimento. A tentativa Apple de 17/10 copiava o iOS (cartões do Saúde, listas do Ajustes, vidro) e foi rejeitada. Esta parte do ícone do pote e dá a cada módulo um objeto que mostra o estado e responde ao dedo.

## Fundação
- Tokens em `src/index.css`. Branco e tinta `#1d1d1f`; no escuro, preto puro. Vidro só no que flutua sobre a lista (menu, campo de adicionar), nunca no conteúdo.
- Cor de ação: o verde do ponto do ícone (`--dot`), em tom mais fundo para texto e botões (`--accent`). Vermelho só para apagar e atraso.
- SF Pro (fonte do sistema), Inter onde não houver. Título 40/700, número principal até 54/700, item 18/500, apoio 15, legenda 13.
- Textos em caixa baixa. Margem única `--gutter` (20px, 28px no tablet).

## Um objeto por módulo
- **Mercado: o pote** (`Jar.tsx`, física em `src/lib/jar.ts`). É o ícone com conteúdo: o ponto verde e o que já foi pego. Pegar faz o emoji voar da linha, a tampa abrir e o item cair. Finalizar esvazia. Tocar no pote sacode. Faz o papel da antiga barra de progresso.
- **Contas: a régua do mês** (`MonthStrip.tsx`). Um traço por dia, mais alto onde vence conta: preto a vencer, vermelho atrasada, verde paga. Passar o dedo mostra quanto vence até aquele dia e apaga na lista o que vem depois.
- **Desejos: quanto guardar** (`WishesScreen.tsx`). O controle deslizante rearruma a fila por mês enquanto o dedo arrasta. Só grava ao soltar.
- **Início**: três painéis com esses mesmos objetos, mais o campo de adicionar embaixo, no mesmo lugar dos módulos.

## Menu de vidro
Pedido do Lucas em 20/12/2026 (`TabBar.tsx`, tokens `--glass` e `--lens`).
- Cápsula flutuante no celular; a lista passa por baixo e se dissolve. Barra lateral lisa a partir de 900px.
- A lente é uma segunda cópia das abas, verde e ampliada, vista só através dela. Desliza com mola e estica com a velocidade.
- Segurar levanta a lente; arrastar leva até outra aba, e a tela só troca ao soltar. Tocar na aba atual volta ao topo.
- Descendo a lista, a barra encolhe e perde os nomes; subindo, volta.
- O Safari não aplica distorção de imagem no fundo do vidro (`backdrop-filter` com SVG), então o efeito usa desfoque, borda de luz e a lente ampliada, que funcionam em todos os aparelhos.
- Reduzir Transparência deixa tudo sólido.

## Movimento
- **Troca de tela** (`Stage.tsx`): do início, o painel cresce até virar o módulo e encolhe de volta para o lugar. Entre módulos, o conteúdo entra do lado da aba. O campo e as abas ficam parados. Trocar no meio da animação interrompe a anterior.
- **Folhas** empurram o app para trás no celular.
- **Algarismos** rolam um a um (`Digits.tsx`), contados da direita.
- Tudo responde a um gesto. A única animação de abertura é o conteúdo caindo no pote, uma vez por sessão.
- Reduzir Movimento: sem voo, sem queda, sem zoom; o estado final aparece direto.

## Estrutura e gestos
- `Screen`, `SwipeRow`, `Sheet`, `Composer`, `Dock` em `src/components/ui.tsx`. Barra lateral a partir de 900px.
- Direita: pegar, pagar, realizar. Esquerda: apagar, sempre com desfazer. Arrastar nunca vira toque no que estava embaixo do dedo.
- Tocar no círculo conclui; tocar na linha abre a edição, com a mesma gramática do campo.

## Acessibilidade
Foco visível, fundo inert sob folhas, Escape fecha, retorno do foco ao gatilho. Régua e controle funcionam pelo teclado. O pote é decorativo para leitores de tela; o progresso é lido em "Itens no carrinho". A tela que está saindo fica inert.

## Ícone
Desenho do Lucas: um pote visto de frente, contorno preto `#161616` com cantos arredondados e um ponto verde `#3E9E68`, sobre papel `#FAFAF7`. A geometria fica em `src/lib/brand.ts` e em `scripts/icons.mjs` (tela de 560), e `node scripts/icons.mjs` gera tudo, do jeito que a Apple entrega:
- **iPhone e iPad** (`apple-touch-icon.png`, 180px): quadrado cheio e opaco; o sistema recorta os cantos.
- **Mac e computador** (`icon-192/512.png`): grade do macOS, corpo de 824 em 1024 no formato contínuo da Apple, com sombra suave.
- **Android** (`maskable-512.png`, `icon-1024.png`): quadrado cheio; o desenho cabe na zona segura.
- **Aba do navegador** (`favicon.svg`, 32 e 48px): ícone recortado, com o desenho um pouco maior para ler pequeno.
- **Safari** (`mask-icon.svg`): só o desenho, em uma cor.
Dentro do app, `Mark` (o desenho na cor do texto, com o ponto verde) aparece na tela de entrar, no carregamento e na barra lateral. `AppIcon` é o ícone recortado, para quando for preciso mostrar o ícone inteiro.
