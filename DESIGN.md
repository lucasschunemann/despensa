# despensa: sistema visual (22/12/2026)

Pedido do Lucas: uma mescla de Apple e Notion, minimalista, profissional, toda em preto e branco, com o movimento como protagonista. As duas versões anteriores do mesmo dia foram rejeitadas: fundo burgundy, e depois pote, régua do mês, capas e painéis ("muita coisa na tela, forçou demais a Apple"). Não voltar a elas.

## Um plano só
- Sem folha, painel, cartão, sombra ou ilustração nas telas. Só o menu e as folhas (`Sheet`) flutuam.
- Toda tela de módulo tem a mesma ordem: **título e número na mesma linha, uma linha fina, a lista**. O que já foi feito fica recolhido no fim (`Fold`).
- A linha fina diz algo: no mercado, quanto da compra já foi pega; nas contas, quanto do mês já foi pago; nos desejos, é o próprio controle de quanto guardar.
- O início são três linhas iguais aos cabeçalhos dos módulos ("mercado 4"), embaixo, perto do polegar. Nada de cartões.
- Ação rara não ocupa a tela: busca atrás da lupa; nova pasta e selecionar contas atrás de "mais opções"; onde adicionar, no início, só aparece ao escrever.

## Cor e texto
- Preto, branco e cinza sem matiz, nos dois temas. Sem cor de acento. Tokens no topo de `src/index.css`.
- Atraso se diz com palavra e peso ("**venceu dia 5**"). Pastas não têm cor. Listas não têm emoji.
- Cor só em conteúdo das pessoas: gatos, fotos dos desejos, reações.
- SF Pro (fonte do sistema), Inter onde não houver. Título 32/700, número 32/400, item 17, apoio 15 e 14.
- Textos em caixa baixa. Margem única `--gutter` (24px; 28 no tablet; 18 no iPhone de 320).

## Movimento
- **Abrir um módulo** (`Stage.tsx`): a linha tocada viaja até o topo e vira o cabeçalho; as vizinhas se afastam; a lista entra depois, uma linha por vez, com o caminho livre. Na volta, o inverso. O elemento que viaja tem `data-shared`, o que entra em sequência tem `data-rise`.
- **Entre módulos**: tudo entra do lado da aba, em cascata.
- **Adicionar** (`launch.ts`): o texto escrito sai do campo e vira a linha da lista. No início, vai até o número do módulo.
- **Pegar e pagar**: o círculo enche e solta uma onda, o risco atravessa o nome, a linha fecha, o número rola (`Digits.tsx`) e a linha do topo anda.
- **Rolar**: o título encolhe para dentro do topo (CSS, `animation-timeline`).
- Molas macias, sem quique grande. Uma curva só no CSS: `--ease`.
- Reduzir Movimento: o estado final aparece direto.

## Menu de vidro
`TabBar.tsx`, tokens `--glass` e `--lens`. É o único elemento no padrão da Apple, a pedido dele.
- Cápsula flutuante no celular, barra lateral lisa a partir de 900px.
- A lente é uma segunda cópia das abas, vista só através dela. Desliza com mola, estica com a velocidade e pode ser arrastada até outra aba; a tela só troca ao soltar.
- Descendo a lista, a barra encolhe e perde os nomes; subindo, volta.
- Reduzir Transparência deixa tudo sólido.

## Estrutura e gestos
- `Screen`, `Line`, `Fold`, `SwipeRow`, `Sheet`, `Composer`, `Dock` em `src/components/ui.tsx`.
- Direita: pegar, pagar, realizar. Esquerda: apagar, sempre com desfazer. Arrastar nunca vira toque no que estava embaixo do dedo.
- Tocar no círculo conclui; tocar na linha abre a edição, com a mesma gramática do campo.

## Acessibilidade
Foco visível, fundo inert sob folhas, Escape fecha, retorno do foco ao gatilho. As linhas do topo são barras de progresso com nome. A tela que está saindo fica inert.

## Ícone
Desenho do Lucas: um pote visto de frente, contorno preto `#161616` com cantos arredondados e um ponto da mesma cor (já foi verde e burgundy; preto desde 22/12/2026, a pedido dele), sobre papel `#FAFAF7`. A geometria fica em `src/lib/brand.ts` e em `scripts/icons.mjs` (tela de 560), e `node scripts/icons.mjs` gera tudo, do jeito que a Apple entrega:
- **iPhone e iPad** (`apple-touch-icon.png`, 180px): quadrado cheio e opaco; o sistema recorta os cantos.
- **Mac e computador** (`icon-192/512.png`): grade do macOS, corpo de 824 em 1024 no formato contínuo da Apple, com sombra suave.
- **Android** (`maskable-512.png`, `icon-1024.png`): quadrado cheio; o desenho cabe na zona segura.
- **Aba do navegador** (`favicon.svg`, 32 e 48px): ícone recortado, com o desenho um pouco maior para ler pequeno.
- **Safari** (`mask-icon.svg`): só o desenho, em uma cor.
Dentro do app, `Mark` (o desenho na cor do texto, toda em uma cor) aparece na tela de entrar, no carregamento e na barra lateral. `AppIcon` é o ícone recortado, para quando for preciso mostrar o ícone inteiro.
