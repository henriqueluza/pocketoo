# Runbook: rollback de staging

Ações feitas por um humano; agentes não publicam. O rollback de produção será descrito na Issue #3.

## Rules, índices, Functions e Hosting

1. Reverta o commit com problema por um PR (`git revert`) e faça o merge: o `deploy-staging` publica a `main` revertida.
2. Para voltar antes disso, reexecute no GitHub Actions a execução do `deploy-staging` do último commit bom. O próximo push em `main` publica a `main` de novo, então faça o revert em seguida.

Cuidados:

- Se a reversão remover uma Function já publicada, o deploy não interativo aborta e mostra o comando para apagá-la. Confira o projeto (`pocketoo-staging`), apague à mão e reexecute o workflow.
- O deploy não interativo não apaga índices que saíram de `firestore.indexes.json`; se for preciso, remova pelo console do Firebase.
- Dados gravados no Firestore não voltam com o rollback.

## App (build `preview`)

Não há atualização OTA (o `expo-updates` não está instalado). Instale de novo, pelo painel do EAS, o build `preview` anterior. Depois do revert em `main`, o pipeline gera um build novo.

## Conferir

- A execução do `deploy-staging` terminou verde e o resumo mostra o commit esperado.
- O build `preview` aparece como concluído no painel do EAS.
