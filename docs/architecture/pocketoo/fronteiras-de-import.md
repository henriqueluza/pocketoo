# Fronteiras de import (teste de arquitetura)

Aplicação da seção "Teste de arquitetura" do [ADR-0001](ADR-0001-stack.md). As regras ficam em `eslint.config.mjs`, rodam em `npx eslint .` (job `validate`) e são provadas por `tests/architecture/boundaries.test.ts`.

## Camadas e o que cada uma pode importar

Regra `boundaries/dependencies` (`eslint-plugin-boundaries` 7), com padrão `disallow`: o que não está na tabela é erro.

| Camada | Caminho | Pode importar |
|---|---|---|
| `routes` | `apps/mobile/app/**` | `feature`, `shared` |
| `feature` | `apps/mobile/src/features/<nome>/**` | a própria feature, `shared`, `domain` |
| `shared` | `apps/mobile/src/shared/**` | `shared`, `domain` |
| `domain` | `packages/domain/**` | só o próprio domínio |
| `functions` | `functions/**` | `domain` |

- Uma feature nunca importa outra feature, nem por caminho relativo nem pelo alias `@/features/...`. O que duas features precisam em comum vai para `shared` ou para o domínio.
- Rotas não importam o domínio direto: passam por uma feature.
- Imports dentro da mesma camada (e da mesma feature) são livres.
- Pacotes do npm e módulos do Node não passam por esta regra; quem os limita é a regra abaixo.

## Framework e SDK fora das camadas puras

Regra `no-restricted-imports` nos arquivos de:

- `packages/domain/**`
- `apps/mobile/src/features/*/application/**`
- `apps/mobile/src/features/*/model/**`

Nesses arquivos (inclusive nos testes deles) é erro importar `react-native`, `expo` e `expo-*`, `@react-native-firebase/*`, `firebase` e `firebase-*` (`firebase-admin`, `firebase-functions`) e `@anthropic-ai/*`, com ou sem subcaminho. As demais pastas de uma feature (`ui/`, `hooks/`, `storage/`) podem importar esses pacotes.

## O que as regras não cobrem

- Arquivos fora das cinco camadas não são classificados e não são verificados: `apps/mobile/app.config.ts`, `apps/mobile/featureContext.ts`, `apps/mobile/src/__tests__/**`, `tests/**` e qualquer pasta nova em `apps/mobile/src/` que não seja `features/` ou `shared/`. O composition root não precisa de camada própria: a montagem fica no layout raiz (`apps/mobile/app/_layout.tsx`, camada `routes`) e o container, o tema e o i18n ficam em `shared`, que não importa features (ver README, "Composition root"). O `featureContext.ts` é a exceção fora das camadas: só declara o `require.context` que encontra os `register.ts` das features, para o layout raiz carregá-los com `loadModules` (de `shared`). Código de montagem movido para fora de `app/`, `features/` e `shared/` ficaria sem verificação e exigiria uma camada nova aqui.
- A ordem entre as pastas de uma mesma feature (`ui` → `hooks` → `application` → `model`) não é imposta.
- O import só é verificado quando o ESLint consegue resolvê-lo. O alias `@/` é resolvido pelo `tsconfig.json` de `apps/mobile`; um alias novo precisa entrar em `settings['import/resolver']`.
- `react-native-*` de terceiros e `@firebase/*` não estão na lista de SDKs barrados.

## Como mudar

Uma camada nova ou uma permissão nova é decisão de arquitetura: altere o ADR, depois `eslint.config.mjs`, esta tabela e as fixtures em `tests/architecture/fixtures/`, que espelham os caminhos do monorepo e são ignoradas pelo lint da raiz.
