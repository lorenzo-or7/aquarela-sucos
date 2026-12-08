# Aquarela · proposta navegável

Site-proposta da Aquarela: seis sucos em garrafa de vidro de 300 ml com tampa dourada. É um protótipo comercial. Preços, caixas, conta, sacola e formulários são **demonstrativos** (`demo: true`), e nada é enviado nem cobrado.

## Rodar

```bash
npm install
npm run dev       # http://localhost:5180
npm run build     # tsc + vite → dist/ (base relativa, abre em qualquer subpasta)
npm run preview
```

- **Rollup em WebAssembly:** `package.json` força `rollup` → `@rollup/wasm-node` (em `overrides`). Neste Windows, o Controle de Aplicativos bloqueia o binário nativo do Rollup. Se precisar do nativo, remova o `overrides` e reinstale.
- **Pipeline de imagens:** `npm run assets` regenera `public/assets/` e `src/data/assetMeta.json` a partir de `source-assets/` (Sharp). Também roda por etapa: `node scripts/prepare-assets.mjs brand|bottles|fruits|campaigns|textures`.
- **Animações em painel oculto (só em dev):** `?raf=timeout` antes do `#` (ex.: `http://localhost:5180/?raf=timeout#/`) simula quadros quando o navegador suspende `requestAnimationFrame`, como nos painéis ocultos de testes automatizados.

## Rotas (hash)

`#/`, `#/sabores`, `#/produto/:slug`, `#/nossa-essencia`, `#/revendedores`, `#/minha-conta`, `#/carrinho`, `#/contato`. Qualquer outra rota mostra a 404 autoral. `#/monte-sua-caixa` só existe com o kit ativado (abaixo).

## Feature flag: Monte sua caixa (suspensa)

`src/config/features.ts` → `ENABLE_KIT_BUILDER`, desligada por padrão enquanto a Aquarela não confirmar a venda de caixas. Desligada, a seção da landing, a rota, os links (navbar, menu, rodapé, produto, sacola vazia) e as chamadas somem, e os módulos do kit nem entram no bundle. Código, caixa 2.5D, formatos de 6 e 12 e integração com a sacola continuam no projeto. Para reativar: crie `.env` com `VITE_ENABLE_KIT_BUILDER=true` e rode o build.

## Pontos de integração

| O quê | Onde | Hoje |
|---|---|---|
| Preço e limites | `src/data/demo.ts` (`DEMO`, centavos) | R$ 12,90 de exemplo; caixa = garrafas × preço, sem desconto |
| Formatos de caixa | `src/data/demo.ts` (`BOX_FORMATS`) | 6 e 12 × 300 ml, conceituais (kit suspenso) |
| Catálogo | `src/data/flavors.ts` | os 6 SKUs das embalagens fornecidas |
| Textos de marca | `src/data/content.ts` | sem história, origem ou alegações |
| Sacola | `src/lib/store.ts` (`localStorage['aquarela.cart']`, versão 1, sem dados pessoais) | trocar `persist`/`load` por API de carrinho |
| Pedido | `src/lib/commerce.ts` (`orderText`) e `CartDrawer` | resumo local com botão de copiar; plugar checkout real aqui |
| Revenda | `src/pages/Resellers.tsx` (`submit`) | validação local; termina em “Simulação concluída — nenhum dado foi enviado” |
| Contato | `src/pages/Contact.tsx` e `DEMO.contactEmail` | formulário simulado; `contato@aquarela.example` sem link |
| Conta | `src/pages/Account.tsx` | sem login, sem senha, sem autenticação simulada |

## Arquitetura (resumo)

- **Palco 3D único:** `components/three/ProductStage.ts` usa um canvas fixo, renderização sob demanda, DPR adaptativo e fallback 2D quando o WebGL falha ou o contexto se perde.
  - A garrafa (`AquarelaBottle.ts`) é torneada a partir do perfil medido na foto, com rótulo desenrolado e giro limitado a ±30°.
  - O mesmo palco percorre hero → faixa → jornada e pousa no card da coleção.
- **Geometria compartilhada:** `lib/stageGeometry.ts` define os quadros 1440×900 e 390×844 que CSS e WebGL usam juntos.
- **Hero:** `components/hero/` (`FlavorTransition` coreografa a troca), com paleta de seis godês, autoplay que pausa em interação, foco ou aba oculta, teclado e swipe.
- **Jornada:** `components/storytelling/` tem quatro atos fixados por ScrollTrigger, totalmente reversíveis.
  - Explosão determinística: 16 peças no desktop, 9 no celular.
- **Caixa:** `components/kit/Crate.tsx` desenha uma caixa expositora 2.5D em SVG + HTML, sem segundo WebGL. `KitBuilder.tsx` faz o voo em arco card → vão (e o inverso), a confirmação de troca de formato, o destaque de caixa completa e as etapas no celular.
- **Voo à sacola:** `lib/flyToCart.ts`. O contador só sobe no impacto.
- **Estilos:** `src/styles/` (`tokens`, `global`, `hero`, `sections`, `pages`).
  - Cores: marinho #1E214F, creme #F6F1E8, areia #EEE6D8, pigmentos pastel e dourado #C9A55A.
  - Fontes: Calistoga nos títulos, DM Sans no resto.
  - As aguadas são texturas em tons de cinza tingidas por CSS (`mask-image`).

## Desempenho da hero (V2)

- O Three.js fica num pedaço próprio (`ProductStage`), carregado só pela landing. Pacote principal: cerca de 348 kB (era 857 kB).
- Materiais `MeshStandardMaterial` sem clearcoat/sheen. As variantes opaca e translúcida são compiladas antes da primeira troca.
- As texturas são decodificadas com `createImageBitmap`, fora da thread principal.
- O DPR começa em 1,5 e se adapta ao intervalo real entre quadros: cai abaixo de 48 fps e sobe com 60 fps estáveis.
- Sem `backdrop-filter` nem `mix-blend-mode` sobre o canvas animado. O grão de papel é um ladrilho estático (`tex/paper.webp`).
- A hero monta só o sabor de abertura. Os vizinhos e o restante entram em momentos ociosos, e a garrafa 2D só é baixada quando o WebGL falta ou cai.
- O progresso do autoplay é uma pincelada animada por `transform`, sem repintura de SVG.
- Amostras da paleta: `npm run assets` (ou `node scripts/prepare-assets.mjs swatches`) gera `tex/swatch-1..6.webp`.

## Engenharia reaproveitada

A base técnica (palco persistente, coreografia de troca, ScrollTrigger, voo à sacola, store, roteador) foi portada do projeto de referência. A identidade visual, os textos, as cores, a composição, a caixa 2.5D, a paleta da hero, as aguadas e o pipeline de imagens são próprios da Aquarela. Nenhum asset, texto, contato ou metadado da referência é publicado.

## Publicação no GitHub Pages

Repositório: `aquarela-sucos`. O workflow `.github/workflows/pages.yml` instala dependências, compila com base `/aquarela-sucos/` e publica somente `dist/`. Configure Settings → Pages → Build and deployment → Source: GitHub Actions. O kit continua desativado e a meta `noindex, nofollow` é preservada porque este é um protótipo. O link público previsto é https://lorenzo-or7.github.io/aquarela-sucos/ .
