# Infraestrutura

Decisões de hospedagem em `docs/architecture/pocketoo/ADR-0001-stack.md`. A configuração feita uma única vez por um humano está no `README.md`, seção "Deploy em staging".

## Ambientes

| Ambiente | Firebase | App | Como é publicado |
|---|---|---|---|
| local | Emulator Suite (`demo-pocketoo`) | dev client (perfil `development`, que usa a configuração Firebase de staging) | não é publicado |
| staging | `pocketoo-staging` | build interno do perfil `preview` | automático a cada push em `main`, depois que o workflow for ativado |
| produção | `pocketoo-prod` | ainda não definido | Issue #3 |

## Pipeline de staging (`deploy-staging`)

Estado: **proposta inativa** em `docs/infra/deploy-staging.workflow.yml`, até um humano movê-la para `.github/workflows/` (README, "Deploy em staging").

| Job | O que faz | Credencial |
|---|---|---|
| `firebase` | `npm ci` e publicação em `pocketoo-staging`, limitada a `firestore:rules`, `firestore:indexes`, `functions` e `hosting` | OIDC (Workload Identity Federation) com a service account de deploy; só este job tem `id-token: write` |
| `eas-preview` (depois do `firebase`) | pede o build Android do perfil `preview` com `eas-cli@27.11.0` | secret `EXPO_TOKEN` |

- Gatilho: só push em `main`. Os dois jobs usam o GitHub environment `staging`.
- Um deploy por vez (`concurrency: deploy-staging`); o que está em andamento não é cancelado.
- O build é pedido com `--no-wait`: workflow verde significa que o build foi aceito, não que terminou. Acompanhe o resultado e o link de instalação no painel do EAS.
- O resumo da execução registra o commit publicado em `pocketoo-staging`.
- Não há smoke test pós-deploy.

## O que é publicado

| Alvo | Origem |
|---|---|
| Firestore Rules | `firestore.rules` |
| Índices | `firestore.indexes.json` (vazio) |
| Functions (2ª geração, `southamerica-east1`) | `functions/lib`, gerado por `functions/build.mjs` no `predeploy` do `firebase.json`; hoje nenhuma Function é exportada |
| Hosting | `hosting/` (só `robots.txt` com `Disallow: /`), com os headers `X-Content-Type-Options`, `X-Frame-Options` e `Referrer-Policy` |

O `functions/lib/package.json` gerado lista só as dependências de produção e não tem lockfile: as versões transitivas são resolvidas pelo Cloud Build a cada publicação.

## Configuração e segredos

| Onde | Nome | Tipo |
|---|---|---|
| GitHub environment `staging` | `GCP_WORKLOAD_IDENTITY_PROVIDER`, `GCP_DEPLOY_SERVICE_ACCOUNT`, `EAS_PROJECT_ID` | variáveis |
| GitHub environment `staging` | `EXPO_TOKEN` | secret |
| EAS, ambientes `preview` e `development` | `GOOGLE_SERVICES_JSON` | arquivo (`sensitive` ou `secret`) |
| EAS | keystore Android | gerada e guardada pelo EAS na primeira build interativa |

Não existe chave de service account no repositório nem nos secrets.
