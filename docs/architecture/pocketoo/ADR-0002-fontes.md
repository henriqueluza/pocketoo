# ADR-0002 — Fontes do app

- Status: proposto (decisão tomada em execução não assistida, na Issue #120; vale com a aprovação do PR)
- Data: 2026-12-03
- Substitui: a linha "Fonte" da tabela "Stack" do [ADR-0001](ADR-0001-stack.md). O restante do ADR-0001 continua valendo.
- Base: Issue #120, `docs/design/pocketoo.md` (seção "Tipografia")

## Contexto

O Figma usa SF Pro e SF Pro Rounded, cuja licença não cobre Android. O ADR-0001 fixou Inter no Android e deixou os títulos do modo Pessoal "a decidir na revisão do design", com uma substituta arredondada de licença aberta. A candidata registrada no design era Nunito 700.

## Decisão

- **Inter** (OFL) no Android, mantida, nos pesos 400, 500, 600 e 700.
- **Nunito 700** (OFL) nos títulos do modo Pessoal. No modo Empresa os títulos usam Inter 600.
- Arquivos dos pacotes `@expo-google-fonts/inter` e `@expo-google-fonts/nunito`, ambos na versão exata `0.4.2`, sem scripts de instalação e sem advisories conhecidas na análise com `supply-chain-risk-auditor`.
- Carregamento em runtime com `useFonts`, do `expo-font`, no layout raiz.
- Um arquivo por peso, importado por subcaminho (`@expo-google-fonts/inter/400Regular`), para o bundle levar só os 5 TTFs usados (cerca de 1,5 MB).
- As rotas só são desenhadas com as fontes prontas, para o texto não trocar de fonte na frente da usuária. Se o carregamento falhar, o app abre com a fonte do sistema.

O ADR-0001 prevê a fonte do sistema (SF) no iOS na Fase 2. Isso continua valendo, mas **ainda não está implementado**: o código carrega as mesmas fontes em qualquer plataforma.

## Alternativas descartadas

- **Config plugin do `expo-font`** (fontes embutidas no build nativo).
- **TTFs copiados para os assets do repositório.**
- **Outra fonte arredondada** no lugar da Nunito 700.

## Consequências

- (+) Licença aberta nas duas famílias; a divergência entre código e Figma continua limitada à fonte.
- (+) Versões fixas e arquivos vindos do lockfile, sem binários copiados para o repositório.
- (−) A primeira tela espera o carregamento das fontes.
- (−) Cada peso é uma família própria: um peso novo exige importar mais um arquivo.
- Pendente para a Fase 2: usar a fonte do sistema no iOS.
