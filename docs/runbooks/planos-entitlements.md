# Runbook: planos e flags

O app lê o plano em `entitlements/{uid}` (campo `plan`: `free` | `founder`) e a flag `planos_ativos` no Remote Config. Sem documento, sem sessão, erro ou valor desconhecido, o plano é `free`. Sem Remote Config, `planos_ativos` é `false` (padrão embutido no app).

## Conceder o plano `founder`

O cliente não escreve em `entitlements` (as Rules permitem só leitura pela dona). Um humano faz a escrita:

1. Escolha o projeto certo: `pocketoo-staging` ou `pocketoo-prod`.
2. No console do Firebase, abra Firestore e crie ou edite o documento `entitlements/<uid da cliente>` com `{ plan: "founder" }`. O mesmo vale via Admin SDK.
3. O app atualiza sozinho (observa o documento em tempo real).

Para voltar ao `free`, altere `plan` para `"free"` ou apague o documento.

## Criar o parâmetro `planos_ativos`

Em cada projeto (`pocketoo-staging` e `pocketoo-prod`), no Remote Config: crie o parâmetro `planos_ativos`, tipo boolean, valor padrão `false`, e publique. O app busca e ativa o valor na abertura; se estiver offline, usa o último valor ou o padrão embutido.
