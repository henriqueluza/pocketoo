#!/usr/bin/env bash
# Regera os mascotes do app e o registro deles a partir de docs/design/mascotes (PNG 512 px).
# Precisa de cwebp.
set -euo pipefail
cd "$(dirname "$0")/.."
destino=apps/mobile/assets/mascotes
mkdir -p "$destino"
rm -f "$destino"/*.webp
for origem in docs/design/mascotes/*.png; do
  nome=$(basename "$origem" .png)
  for tamanho in 40 44 56 96; do
    for escala in 1 2 3; do
      sufixo=$([ "$escala" = 1 ] || echo "@${escala}x")
      lado=$((tamanho * escala))
      cwebp -quiet -q 80 -resize "$lado" "$lado" "$origem" -o "$destino/$nome-$tamanho$sufixo.webp"
    done
  done
done

registro=apps/mobile/src/shared/ui/mascot/imagens.generated.ts
{
  echo '// Gerado por scripts/gerar-mascotes.sh. Não edite.'
  echo '/* eslint-disable @typescript-eslint/no-require-imports -- o Metro só empacota `require` literal. */'
  echo "import type { ImageSourcePropType } from 'react-native';"
  echo
  echo 'export const IMAGES = {'
  for origem in docs/design/mascotes/*.png; do
    nome=$(basename "$origem" .png)
    chave=$([[ $nome == *-* ]] && echo "'$nome'" || echo "$nome")
    echo "  $chave: {"
    for tamanho in 40 44 56 96; do
      echo "    $tamanho: require('../../../../assets/mascotes/$nome-$tamanho.webp') as ImageSourcePropType,"
    done
    echo '  },'
  done
  echo '} as const;'
  echo
  echo 'export type MascotName = keyof typeof IMAGES;'
} > "$registro"
