# Pocketoo

App Android de finanças para uma microempresa de eventos: controla o dinheiro pessoal (CPF) e o da empresa (CNPJ) em um só lugar, com limites, planejamento e registro rápido de gastos. Produto em `docs/product/pocketoo/PRD.md`; decisões de stack em `docs/architecture/pocketoo/ADR-0001-stack.md`. Esta é a base do monorepo; as funcionalidades chegam nas Issues seguintes.

## Estrutura

| Caminho | O que é |
|---|---|
| `apps/mobile` | App `@pocketoo/mobile`: Expo SDK 58 + Expo Router. `app/` contém só rotas; o código fica em `src/`, com uma pasta por feature em `src/features/`. Perfis de build em `eas.json` |
| `packages/domain` | `@pocketoo/domain`: TypeScript puro (regras de dinheiro), consumido como fonte pelos outros workspaces |
| `functions` | `@pocketoo/functions`: Cloud Functions for Firebase 2ª geração, região `southamerica-east1` |
| `firestore.rules` | Regras do Firestore; por ora negam todo acesso |
| `firestore.indexes.json` | Índices compostos do Firestore; por ora nenhum |
| `hosting` | Arquivos do Firebase Hosting; por ora só `robots.txt`, que bloqueia indexação (as páginas legais dependem de revisão humana, Issue #77) |
| `tests/rules` | Testes das Rules no Emulator do Firestore |
| `tests/deploy` | Testes do workflow de staging, do `eas.json` e do pacote de Functions |

Testes unitários ficam em `__tests__/*.test.ts(x)` dentro de `src/` de cada workspace (nunca em `apps/mobile/app/`).

## Pré-requisitos

- Node 24 (`.nvmrc`; mínimo 24.12.0).
- Java 21 ou superior, necessário só para `npm run test:rules` (Emulator do Firestore).
- `cwebp` (no macOS, `brew install webp`), necessário só para regerar as imagens dos mascotes.

## Instalação

```
npm ci
```

Rode na raiz. O `.npmrc` define `ignore-scripts=true`: os scripts de instalação das dependências ficam desligados de propósito.

## Comandos de qualidade

```
npx prettier --check .                 # ou: npm run format:check (npm run format aplica a formatação)
npx eslint .                           # ou: npm run lint
npx tsc --noEmit -p apps/mobile        # idem para packages/domain e functions; npm run typecheck roda os três e o de `tests`
npx jest --ci                          # ou: npm test
npm run test:rules
```

`npm run build -w @pocketoo/functions` monta `functions/lib`, o diretório de Functions enviado ao Firebase: `index.js` com o `@pocketoo/domain` embutido (esbuild) e um `package.json` só com as dependências de produção. Não há lockfile nesse pacote, então o Cloud Build resolve as dependências transitivas na hora da publicação.

Em `apps/mobile`, também: `npx expo-doctor` e `npx expo export --platform android` (atalho: `npm run export:android -w @pocketoo/mobile`).

### Iniciar o app

```
npm run start -w @pocketoo/mobile
```

Sobe o Metro com `expo start --dev-client`: o app abre em um dev build, não no Expo Go. O dev build vem do perfil `development` do EAS, que depende da configuração única descrita em "Deploy em staging"; até ela existir não há como abrir o app em um aparelho, e a validação é pelos comandos de qualidade acima.

### Testes das Rules

`npm run test:rules` sobe o Emulator do Firestore com o projeto `demo-pocketoo` (porta 8080, não usa projeto real nem credenciais) e roda `tests/rules/firestore.rules.test.ts` contra `firestore.rules`. Exige Java 21+.

### CI

O workflow `.github/workflows/ci.yml` (job `validate`) roda em todo PR para `main`: `npm ci`, os comandos de qualidade acima, `npx expo-doctor` e `npx expo export --platform android`. Usa o Node do `.nvmrc` e Java 21 (Emulator do Firestore); as actions são fixadas por SHA. `.github/workflows` é protegido para agentes: mudança em workflow precisa de autorização explícita na Issue.

## Configuração do Firebase por ambiente

O app usa o `@react-native-firebase`, que lê a configuração do projeto Firebase no arquivo `google-services.json` durante o build nativo. Cada ambiente tem o seu arquivo, e nenhum deles vai para o git (o `.gitignore` cobre `google-services*.json`).

| `APP_ENV` | Projeto Firebase | Arquivo esperado |
|---|---|---|
| (vazio) | nenhum | nenhum: serve para testes, `expo-doctor` e `expo export`, que não fazem build nativo |
| `staging` | `pocketoo-staging` | `apps/mobile/google-services.staging.json` |
| `production` | `pocketoo-prod` | `apps/mobile/google-services.production.json` |

Como obter o arquivo: no console do Firebase, abra o projeto do ambiente, vá em Configurações do projeto → Seus apps → app Android e baixe o `google-services.json`. Salve em `apps/mobile/` com o nome da tabela. Os projetos ainda não existem (Issue #72); quem tem acesso a eles é o responsável pelo projeto.

No EAS, o arquivo entra como variável de ambiente do tipo arquivo chamada `GOOGLE_SERVICES_JSON`, uma por ambiente; quando ela existe, o caminho dela vale no lugar do arquivo local. Em `apps/mobile/eas.json`, os perfis `development` e `preview` definem `APP_ENV=staging` e usam os ambientes de mesmo nome do EAS.

O `apps/mobile/app.config.ts` confere isso ao ser lido. Com `APP_ENV` definido e o arquivo ausente, qualquer comando do Expo para com a mensagem `Configuração do Firebase de <ambiente> não encontrada em <caminho>` (exceção abaixo); um valor diferente de `staging` e `production` para com `APP_ENV inválido`. Para conferir à mão:

```
APP_ENV=staging npx expo config    # em apps/mobile
```

| Variável lida pelo `app.config.ts` | Quem define | Efeito |
|---|---|---|
| `GOOGLE_SERVICES_JSON_ON_EAS=1` | quem só dispara o build no EAS (CI ou um humano) | aceita o `google-services.json` ausente na máquina que dispara; no builder do EAS (`EAS_BUILD=true`) ele continua obrigatório |
| `EAS_PROJECT_ID` | quem dispara o build | vira `extra.eas.projectId`; no builder, o valor vem de `EAS_BUILD_PROJECT_ID`, definido pelo próprio EAS |

O `google-services.json` identifica o projeto e traz uma chave de API restrita ao app; não é credencial de administrador, mas fica fora do git para o repositório não apontar para um ambiente real. Chave do Admin SDK, conta de serviço e a chave da Anthropic nunca entram no app nem no repositório (a da Anthropic fica no Secret Manager de cada projeto).

O pacote Android é `com.pocketoo.app` (`android.package`). Ele só pode ser trocado até o primeiro envio à Play (Issue #80): confirme o nome antes de criar o app Android no Firebase.

### Crashlytics e privacidade

Os dados financeiros da usuária não podem sair do aparelho em relatos de erro. O `iniciarCrashlytics()` (`apps/mobile/src/shared/lib/firebase`) é chamado no `_layout.tsx` e coloca um filtro na frente do manipulador global de erros do Crashlytics. O relato leva só o tipo do erro, o código do Firebase (ex.: `firestore/permission-denied`) e os quadros da pilha; a mensagem do erro nunca é enviada. O filtro só é instalado quando a coleta está ligada (em desenvolvimento ela fica desligada).

Regras para features novas:

- Nunca chame `recordError`, `log`, `setAttribute` ou `setUserId` do Crashlytics diretamente com dados de lançamento ou da usuária. Erro não tratado já passa pelo filtro, e não há motivo para relatar mais que isso.
- O app não tem analytics: `@react-native-firebase/analytics` fica fora do autolinking (`expo.autolinking.exclude` no `apps/mobile/package.json`; ele só existe como peer dependency do remote-config) e a permissão `com.google.android.gms.permission.AD_ID` é bloqueada em `android.blockedPermissions` no `app.config.ts`. Não remova nenhum dos dois. Para conferir: `npx expo-modules-autolinking react-native-config --platform android`.

Risco residual: rejeição de promise não tratada. O manipulador do RN Firebase depende do `promise/setimmediate/rejection-tracking`, que não é acionado com Hermes (Promise nativa). Se o motor JavaScript mudar, reveja este ponto.

### App Check

`iniciarAppCheck()` (`src/shared/lib/firebase/appCheck.ts`) roda no `app/_layout.tsx` e escolhe o provedor pelo build:

- Builds de release (`staging` e `production`, com `__DEV__` falso): Play Integrity.
- Desenvolvimento (`__DEV__`): provedor `debug`.

O token de depuração nunca passa pelo JS nem entra no repositório. Sem token configurado, o SDK nativo gera um e o escreve no logcat (procure `DebugAppCheckProvider` ou `Enter this debug secret into the allow list`). Se preferir um token fixo, defina `FIREBASE_APP_CHECK_DEBUG_TOKEN` no ambiente local antes do build Android (`.env*` já é ignorado pelo git); ele só vale em build depurável.

Registre o token no console do Firebase: App Check → Apps → menu do app Android → Gerenciar tokens de depuração. Faça isso **só no projeto `pocketoo-staging`, nunca em `pocketoo-prod`**.

Para os builds de release, o app precisa estar registrado no Play Integrity no mesmo console, com o SHA-256 do certificado de assinatura. É um passo humano e depende do `android.package` (Issues #2 e #53). Ligar a imposição (enforcement) do App Check em cada serviço também é decisão no console, fora do código.

## Composition root

O layout raiz (`apps/mobile/app/_layout.tsx`) monta três providers em volta de todas as rotas, nesta ordem: i18n, container de dependências e tema. Dentro deles, as rotas ficam em um `Stack` sem cabeçalho. O código dos providers fica em `apps/mobile/src/shared/`, e cada um tem um ponto de extensão.

### Tema (`src/shared/ui/theme`)

`useTheme()` devolve `{ mode, tokens, setMode }`. `mode` é `'personal'` (Pessoal, CPF) ou `'business'` (Empresa, CNPJ); o app começa em `'personal'` e `setMode` troca o modo para todas as telas.

Os tokens ficam em `src/shared/ui/theme/theme.ts`, com o mesmo formato (`ThemeTokens`) nos dois modos:

- `tokens.color`: cores comuns mais o grupo de acento do modo (`accent`, `accentSoft`, `accentInk`, `onAccentMuted`).
- `tokens.category`: cor de cada categoria (`home`, `market`, `restaurants`, `transport`, `subscriptions`, `leisure`, `health`, `events`, `shopping`, `other`), igual nos dois modos.
- `tokens.type`: estilos de texto da tabela "Tipografia" (`amountXL`, `section`, `body`, `caption` etc.), cada um um `TextToken` de `typography.ts` com `fontSize`, `lineHeight`, `fontWeight`, `family`, `fontFamily`, `fontVariant` (algarismos tabulares) e, quando o estilo pede, `altWeight`, `altFontFamily`, `letterSpacing` e `cents` (com `fontFamily` próprio). `family` é o papel da fonte (`'text'` ou `'rounded'`) e `fontFamily` é o arquivo desse papel no peso do estilo: os títulos usam Nunito 700 (`'rounded'`) no Pessoal e Inter 600 (`'text'`) na Empresa. Ao usar o segundo peso, aplique `altFontFamily` junto. Os arquivos são carregados no layout raiz por `useAppFonts()` (`fonts.ts`); as rotas só desenham com as fontes prontas e, se o carregamento falhar, o app abre com a fonte do sistema ([ADR-0002](docs/architecture/pocketoo/ADR-0002-fontes.md)).
- Forma e espaço (`shape.ts`): `tokens.radius`, `tokens.height`, `tokens.space`, `tokens.card` (contorno e preenchimento), `tokens.icon` (tamanho e traço) e `tokens.touchTarget` (alvo de toque mínimo). Entre os modos, só `radius.card` muda (20 no Pessoal, 16 na Empresa).

```tsx
const { tokens } = useTheme();
<View style={{ backgroundColor: tokens.color.accentSoft }}>
  <Text style={{ color: tokens.color.accentInk }}>…</Text>
</View>;
```

Os valores vêm de `docs/design/pocketoo.md` ("Tokens lidos do Figma (v1)"). `__tests__/tokens.test.ts` compara o código com as tabelas "Cor" e "Tipografia" e com a lista "Forma e espaço" dessa seção, e verifica contraste AA nos pares texto/fundo listados no próprio teste; ao mudar uma cor, um estilo de texto ou uma medida, atualize o documento e o código juntos.

### Container de dependências (`src/shared/container`)

É por onde uma tela ou um hook recebe a implementação de uma porta (repositório, relógio, cliente das Functions) sem importar o SDK.

```ts
// quem define a dependência: uma chave tipada
export const CLOCK = createToken<Clock>('Clock');

// módulo de registro: uma função que recebe o registro
export const register: DependencyModule = (registry) => {
  registry.register(CLOCK, () => systemClock);
  registry.register(WORKSPACES, (resolver) => new FirestoreWorkspaces(resolver.resolve(CLOCK)));
};

// quem usa, dentro de um componente ou hook
const clock = useDependency(CLOCK);
```

Ponto de extensão: o `register` de cada feature (ver "Adicionar uma feature"). O layout raiz passa todos a `createContainer(loadModules(featureContext))`, sem lista mantida à mão. O container só resolve o que os módulos registraram: cria cada dependência na primeira vez que ela é pedida e reaproveita a mesma instância depois. A ordem dos módulos não importa. Registrar a mesma chave duas vezes, pedir uma chave sem registro ou fechar um ciclo entre dependências lança erro com o nome da chave. A chave de uma porta usada por mais de uma feature fica em `src/shared/`, porque uma feature não importa outra. Em teste, monte um container só com os módulos falsos necessários e passe-o a `<ContainerProvider container={...}>`.

### i18n (`src/shared/lib/i18n`)

i18next com `pt-BR` como único idioma e os textos embutidos no app. Nos componentes, use `useTranslation()` do `react-i18next`. Texto visível nunca é escrito direto na tela.

Ponto de extensão para textos: os comuns a várias telas vão em `src/shared/lib/i18n/locales/pt-BR/common.json` (namespace padrão). Os de uma feature vão no `locales/pt-BR.json` dela, no namespace com o nome da pasta, acrescentado por `addNamespace()` no `register.ts` (repetir o nome lança erro). Na tela: `const { t } = useTranslation('limits');`.

Ponto de extensão para idiomas: a lista `LANGUAGES` em `src/shared/lib/i18n/i18n.ts`. Com um idioma novo nela, o TypeScript passa a exigir a tradução dele em cada `addNamespace`; a do `common` precisa ser acrescentada à mão em `resources`, no mesmo arquivo, porque o tipo não a cobra. Plurais usam os sufixos do i18next (`_one`, `_other`). Dinheiro não passa pelo i18next: é formatado com `Intl.NumberFormat`.

### Adicionar uma feature

Basta criar a pasta; nenhum arquivo compartilhado é editado.

1. Crie `apps/mobile/src/features/<nome>/locales/pt-BR.json` com os textos da feature (`{}` enquanto não houver nenhum).
2. Crie `apps/mobile/src/features/<nome>/register.ts`, que acrescenta o namespace com o nome da pasta e exporta `register`:

```ts
import type { DependencyModule } from '@/shared/container';
import { addNamespace } from '@/shared/lib/i18n';
import ptBR from './locales/pt-BR.json';

addNamespace('<nome>', { 'pt-BR': ptBR });

// registre aqui as dependências da feature; sem nenhuma, o corpo fica vazio
export const register: DependencyModule = () => {};
```

O layout raiz encontra o arquivo por `apps/mobile/featureContext.ts` (`require.context` do Metro) e o carrega com `loadModules`; um `register.ts` sem o export `register` lança erro com o caminho do arquivo. `src/__tests__/features.test.ts` cobra a convenção: toda pasta em `src/features/` precisa ter `register.ts`, `locales/pt-BR.json` e o namespace com o próprio nome.

Já existem as pastas das features do ADR-0001 (`auth`, `workspaces`, `transactions`, `cards`, `recurring`, `debts`, `limits`, `quick-entry`, `onboarding`, `summaries`, `import`, `settings`) e `planos`, todas com módulo de registro vazio e sem textos.

### Rotas e barra inferior

`apps/mobile/app/` tem uma rota para cada uma das 53 telas de `docs/design/telas/README.md`. Enquanto a tela não é construída, o arquivo só mostra o nome dela:

```ts
import { emptyScreen } from '@/shared/ui/screen';

export default emptyScreen('Ajuda');
```

A Issue de cada tela substitui o próprio arquivo de rota. O nome escrito direto no arquivo é uma exceção provisória à regra de i18n, que vale só para as rotas vazias. `src/__tests__/routes.test.tsx` guarda o caminho da rota de cada número do README: trocar o conteúdo do arquivo não mexe no teste; só renomear ou apagar a rota exige atualizar a lista dele.

O grupo `app/(tabs)/` tem quatro abas: `index` (Início, tela 01), `cards` (24), `summaries` (05) e `more` (46). A barra é própria (`src/shared/ui/navigation/TabBar.tsx`), com um botão central que abre `/transactions/new` (tela 03). Os textos dela ficam em `common.json` (`tabs.*`) e cores, medidas, ícones e o estilo do rótulo (`tokens.type.tab`) vêm de `useTheme().tokens`. Uma aba nova precisa de um `Tabs.Screen` em `app/(tabs)/_layout.tsx` e de uma entrada na lista `TABS` da barra.

Design: `docs/design/pocketoo.md` (tokens e regras), `docs/design/telas/` (telas), `docs/design/mascotes/`, `docs/design/kit.css`.

### Imagens dos mascotes

`apps/mobile/assets/mascotes/` guarda os WebP gerados a partir dos PNG de `docs/design/mascotes/`, com o nome `<nome>-<40|44|56|96>[@2x|@3x].webp`. Não edite à mão: quando os PNG mudarem, rode `bash scripts/gerar-mascotes.sh` (apaga e recria os WebP e o registro `apps/mobile/src/shared/ui/mascot/imagens.generated.ts`, também não editável à mão) e faça commit do resultado. `src/__tests__/mascotesAssets.test.ts` cobra os tamanhos e escalas de cada mascote (hoje são 12) e o teto de 1,5 MB da pasta; `src/shared/ui/mascot/__tests__/Mascote.test.tsx` cobra que o registro tenha todos os mascotes do design.

Nas telas, use `<Mascote name={...} size={40 | 44 | 56 | 96} />` (de `@/shared/ui/mascot`) em vez de `require` direto; ele é decorativo para o leitor de tela. `mascotForCategory(categoria)` dá o mascote de uma categoria padrão e retorna `undefined` quando não há (`other`); nesse caso a tela mostra só a inicial.

## Limites de uso da IA (Functions)

Toda chamada ao provedor de IA passa por `functions/src/aiGuard.ts`: a função chamável usa `AI_CALLABLE_OPTIONS` (App Check obrigatório, `maxInstances` 2), identifica quem chamou com `requireAiCaller(request)` e chama o provedor dentro de `runAiCall(uid, call)`.

| Variável de ambiente das Functions | Padrão | Efeito |
|---|---|---|
| `AI_DAILY_CALLS_PER_USER` | 30 | Chamadas de IA por usuária por dia (fuso de São Paulo). `0` desliga a IA |
| `AI_MAX_OUTPUT_TOKENS` | 512 | Teto de tokens de saída entregue a cada chamada |

Valor ausente ou inválido cai no padrão. O contador fica em `aiUsage/{AAAA-MM}/daily/{AAAA-MM-DD}_{uid}`, escrito só pelo Admin SDK; o cliente não lê nem escreve esse caminho.

Respostas que o app trata como "siga sem IA" (parser local): `resource-exhausted` com `details.reason = 'ai-daily-limit'` e `unavailable` com `details.reason = 'ai-unavailable'` (o contador não pôde ser lido). O teto mensal de gasto chega na Issue #104.

## Deploy em staging

O pipeline publica a `main` em staging: Rules, índices, Functions e Hosting no projeto `pocketoo-staging` e, em seguida, um build `preview` do app no EAS. O que ele faz e como opera está em `docs/infra.md`; como voltar atrás, em `docs/runbooks/rollback.md`.

**O workflow ainda não está ativo**, porque agentes não escrevem em `.github/workflows`. A proposta está em `docs/infra/deploy-staging.workflow.yml`. Os passos abaixo são feitos uma única vez, por um humano. Dependem dos projetos Firebase (Issue #72) e da conta Expo (Issue #73).

### 1. Google Cloud: OIDC (Workload Identity Federation)

O GitHub Actions se autentica por OIDC: nenhuma chave JSON de service account é criada. Com uma conta que administre o projeto `pocketoo-staging`:

```sh
PROJECT_ID=pocketoo-staging
REPO=henriqueluza/pocketoo
SA="github-deploy@${PROJECT_ID}.iam.gserviceaccount.com"

# APIs usadas pelo OIDC e pelo deploy, incluindo Functions de 2ª geração
gcloud services enable --project="$PROJECT_ID" \
  iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  cloudresourcemanager.googleapis.com serviceusage.googleapis.com \
  firestore.googleapis.com firebaserules.googleapis.com firebasehosting.googleapis.com \
  cloudfunctions.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  run.googleapis.com eventarc.googleapis.com pubsub.googleapis.com storage.googleapis.com

gcloud iam service-accounts create github-deploy \
  --project="$PROJECT_ID" --display-name="Deploy pelo GitHub Actions"

gcloud iam workload-identity-pools create github \
  --project="$PROJECT_ID" --location=global --display-name="GitHub Actions"

# a condição só admite tokens deste repositório, na branch main
gcloud iam workload-identity-pools providers create-oidc pocketoo \
  --project="$PROJECT_ID" --location=global --workload-identity-pool=github \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition="assertion.repository == '${REPO}' && assertion.ref == 'refs/heads/main'"

POOL=$(gcloud iam workload-identity-pools describe github \
  --project="$PROJECT_ID" --location=global --format="value(name)")

gcloud iam service-accounts add-iam-policy-binding "$SA" \
  --project="$PROJECT_ID" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/${POOL}/attribute.repository/${REPO}"

# papéis da service account de deploy: ponto de partida, a ajustar no primeiro deploy
for ROLE in roles/firebaserules.admin roles/datastore.indexAdmin roles/firebasehosting.admin \
  roles/cloudfunctions.admin roles/iam.serviceAccountUser roles/serviceusage.serviceUsageConsumer \
  roles/artifactregistry.reader; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:${SA}" --role="$ROLE" --condition=None
done

# valor de GCP_WORKLOAD_IDENTITY_PROVIDER (passo 3)
gcloud iam workload-identity-pools providers describe pocketoo \
  --project="$PROJECT_ID" --location=global --workload-identity-pool=github --format="value(name)"
```

Se o primeiro deploy falhar por API desabilitada ou permissão faltando, a mensagem diz qual é: habilite a API ou acrescente o papel específico (nunca `Owner` ou `Editor`) e atualize esta lista.

### 2. EAS (Expo)

1. Crie o projeto na conta Expo, com o slug `pocketoo`, e copie o ID dele.
2. Crie o app Android `com.pocketoo.app` no projeto Firebase `pocketoo-staging` e baixe o `google-services.json` (fora do repositório ou no caminho ignorado pelo git).
3. Cadastre o arquivo como variável do tipo arquivo, nos ambientes `preview` e `development`, com visibilidade `sensitive` ou `secret`:

```sh
# em apps/mobile, com o eas-cli autenticado (login)
EAS_PROJECT_ID=<id-do-projeto> npx --yes eas-cli@27.11.0 env:set \
  --name GOOGLE_SERVICES_JSON --type file --value <caminho>/google-services.json \
  --environment preview --environment development --visibility sensitive
```

4. Rode você a **primeira build `preview`, em modo interativo**, para o EAS gerar a keystore Android. O modo não interativo, usado pelo CI, não a gera.

```sh
# em apps/mobile
EAS_PROJECT_ID=<id-do-projeto> GOOGLE_SERVICES_JSON_ON_EAS=1 \
  npx --yes eas-cli@27.11.0 build --profile preview --platform android
```

O perfil `preview` declara o canal `preview` de EAS Update, mas o `expo-updates` ainda não está instalado: o EAS avisa disso no build e o canal não tem efeito (não há atualização OTA).

### 3. GitHub: environment `staging`

Em Settings → Environments, crie `staging`, restrinja as branches de deploy a `main` e cadastre:

| Nome | Tipo | Valor |
|---|---|---|
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | variável | nome completo do provider (`projects/<número>/locations/global/workloadIdentityPools/github/providers/pocketoo`) |
| `GCP_DEPLOY_SERVICE_ACCOUNT` | variável | `github-deploy@pocketoo-staging.iam.gserviceaccount.com` |
| `EAS_PROJECT_ID` | variável | ID do projeto no EAS |
| `EXPO_TOKEN` | secret | token de acesso da conta Expo; vai direto para o GitHub, nunca para o chat ou o repositório |

### 4. Ativar o workflow

Em uma branch sua:

```sh
git mv docs/infra/deploy-staging.workflow.yml .github/workflows/deploy-staging.yml
```

Apague do topo do arquivo o cabeçalho "PROPOSTA" (as duas primeiras linhas de comentário), abra o PR e faça o merge. Os testes de `tests/deploy` passam a ler o arquivo ativo sozinhos. Se o workflow for ativado antes dos passos 1 a 3, ele falha em cada push na `main` com uma mensagem dizendo o que falta configurar.

### 5. Quando existir a primeira Function

Hoje nenhuma Function é exportada. Quando a primeira entrar, defina uma vez a cleanup policy do Artifact Registry; sem ela, o deploy não interativo termina em erro, mesmo com as Functions publicadas.

```sh
npx --no-install firebase functions:artifacts:setpolicy \
  --location southamerica-east1 --project pocketoo-staging
```

O comando só funciona depois que o repositório de imagens existe, ou seja, depois da primeira tentativa de publicar Functions. Se essa execução falhar por isso, rode o comando e reexecute o workflow.

## Kit de agentes (template da software house)

Daqui em diante, este README descreve o kit de agentes que acompanha o repositório.

Template de todo projeto novo. `scripts/setup-project.sh <nome>` (no repositório ai-software-house) cria o repositório a partir daqui e configura labels, Dependabot e o ruleset `protect-main`.

## O que vem pronto

| Caminho | Para quê | Carrega na nuvem? |
|---|---|---|
| `CLAUDE.md` / `AGENTS.md` | Regras do projeto (Claude Code / Codex) | sim |
| `.claude/rules/00-engineering.md` | Princípios sempre ativos (curto) | sim |
| `.claude/rules/lang-*.md` | Regras por linguagem, carregam só ao mexer em arquivos daquela linguagem | sim |
| `.claude/skills/engineering-standards/` | Clean Architecture, SOLID, patterns, testes + 10 guias de stack | sim |
| `.claude/skills/devops-standards/` | Docker, CI/CD, ambientes, Terraform (AWS/Azure/GCP), Railway/Render/Fly, Firebase/Expo EAS, observabilidade | sim |
| `.claude/skills/implement-issue`, `review-pr`, `update-docs` | Fluxo de trabalho dos agentes | sim |
| `.claude/skills/owasp-security`, `security-review`, `differential-review`, `fp-check`, `supply-chain-risk-auditor` | Segurança | sim |
| `.claude/skills/frontend-design`, `web-design-guidelines`, `emil-design-eng`, `ux-laws` | Design de UI (`ux-laws`: as 18 leis de UX como critério de decisão e de revisão) | sim |
| `.claude/agents/` | Subagentes de revisão e apoio (revisão, segurança, QA, UI, documentação, debug, DevOps) — um arquivo por papel | sim |
| `.claude/settings.json` + `.claude/hooks/` | Deny rules + hook que bloqueia force push, push em main, `gh pr merge`, `rm -rf` crítico | sim |
| `.mcp.json` | Context7 (docs de frameworks), Playwright (navegador), Figma (designs) | sim* |
| `.agents/skills/` | Espelho das skills para o Codex (gerado, não edite à mão) | — |
| `scripts/pr-size.py` + `.github/workflows/pr-size.yml` | Mede o PR (aviso > 400, falha > 800 linhas; ignora gerados/lock/docs via `.github/pr-size-ignore`). `size:exception` só por humano | — |
| `.github/workflows/review-pr.yml` | Roda a skill `review-pr` automaticamente em todo PR (Claude Code Action, autenticada com o segredo `CLAUDE_CODE_OAUTH_TOKEN` da assinatura; federação disponível comentada no workflow). Pula drafts e PRs com label `skip-review`/`kit`; push novo não re-revisa — aplique `re-review` | — |

\* Figma usa login OAuth — funciona nas sessões locais depois que você autentica; na nuvem pode não autenticar.

## Fluxo de um projeto

```
architecture-discovery → project-bootstrap (ADR + PRD + Issues) → sprint-planning (Gate 3)
→ dispatch automático → implement-issue (+ qa-tester) → PR
→ review-pr automático no GitHub Actions (code-reviewer ‖ security-reviewer ‖ qa-tester ‖ ui-reviewer)
→ comentário consolidado (+ label needs-human se bloqueante) → você faz o merge
```

## Tutorial: primeiro dia de um projeto novo

1. **Criado o repositório**, abra-o no Orca e confira que o `CLAUDE.md` tem a seção "Stack deste projeto" preenchida pelo `project-bootstrap`.
2. **Ative o CI da stack:** abra `.claude/skills/engineering-standards/references/stacks/<stack>.md`, seção 9, e cole os steps no job `validate` de `.github/workflows/validate.yml` (substituindo o aviso). Faça isso como primeira Issue do projeto.
3. **Aprove os MCPs** na primeira sessão (o Claude Code pergunta antes de usar servidores do `.mcp.json`). Para Figma, rode `/mcp` e autentique.
4. **Context7 (opcional):** sem chave funciona com limite menor. Para mais cota, exporte `CONTEXT7_API_KEY` no seu shell (nunca commite a chave).
5. A partir daí, tudo segue pelo fluxo de Issues.

## Deploy

Agentes nunca fazem deploy (o hook bloqueia deploy, `apply` e `submit`). Depois do **seu** merge em `main`, o CI publica em **staging**; **produção** usa o mesmo artefato e só sai quando **você** dispara o workflow `deploy-production` (botão "Run workflow") com o digest validado em staging — o mesmo workflow serve de rollback. (Em repositório privado, aprovação obrigatória em Environments exige GitHub Enterprise; o disparo manual funciona em qualquer plano.) Detalhes: `.claude/skills/devops-standards/`.

## PRs pequenos

Cada Issue vira **um PR de propósito único** (feat, fix, refactor, test, chore ou docs) com orçamento pela label: `size:xs` ≤ 50, `size:s` ≤ 150, `size:m` ≤ 400 linhas. `size:l` não é implementável — é dividida em várias Issues ligadas por `Depende de #N`, e o dispatch só começa uma Issue quando as dependências fecharam. Se o trabalho crescer no meio, o agente abre o PR só com a fatia coerente e cria Issues de continuação. Guia completo: `.claude/skills/engineering-standards/references/small-prs.md`.

Para liberar um PR grande legítimo (ex.: scaffold gerado por CLI), aplique você mesmo a label `size:exception` no PR — o hook impede agentes de aplicá-la.

## Como os agentes usam os guias de stack

1. O agente lê os manifestos (`package.json`, `*.csproj`, `go.mod`, `pubspec.yaml`, ...) e abre o guia da stack.
2. Lê o **nível de arquitetura** no ADR: `simple` (CRUD/sites), `clean` (regras de negócio reais) ou `clean+ddd` (pagamentos, domínio rico).
3. Implementa seguindo o guia; patterns só com problema presente, citado no PR.
4. Antes do PR, roda os comandos de qualidade (seção 9) e o checklist (seção 10).

Stacks cobertas: .NET · Spring (Java/Kotlin) · Go · NestJS · React/Next.js · React Native/Expo · Flutter · FastAPI · Rust · Laravel.

## Manutenção do kit

- Fonte canônica do kit: **este repositório**.
- Editou algo em `.claude/skills/`? Rode `scripts/sync-agents-mirror.sh` (o CI falha se o espelho do Codex estiver desatualizado).
- Para levar uma versão nova do kit a um projeto que já existe, use `scripts/sync-kit.sh <repo>` no ai-software-house — ele abre um PR no projeto.
- Novas stacks: crie `references/stacks/<stack>.md` com as mesmas 10 seções, adicione a linha na tabela do `SKILL.md` e uma `rules/lang-*.md` se for linguagem nova.
