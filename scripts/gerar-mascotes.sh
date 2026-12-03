#!/usr/bin/env bash
# Regera os mascotes do app a partir de docs/design/mascotes (PNG 512 px). Precisa de cwebp.
set -euo pipefail
cd "$(dirname "$0")/.."
destino=apps/mobile/assets/mascotes
registro=apps/mobile/src/shared/ui/mascote/imagens.generated.ts
rm -f "$destino"/*.webp
{
  echo "/* Gerado por scripts/gerar-mascotes.sh. Não edite. */"
  echo "/* eslint-disable @typescript-eslint/no-require-imports */"
  echo "import type { ImageSourcePropType } from 'react-native';"
  echo "export const imagensDosMascotes = {"
  for origem in docs/design/mascotes/*.png; do
    nome=$(basename "$origem" .png)
    echo "'$nome': {"
    for tamanho in 40 44 56 96; do
      for escala in 1 2 3; do
        sufixo=$([ "$escala" = 1 ] || echo "@${escala}x")
        lado=$((tamanho * escala))
        cwebp -quiet -q 80 -resize "$lado" "$lado" "$origem" -o "$destino/$nome-$tamanho$sufixo.webp"
      done
      echo "$tamanho: require('../../../../assets/mascotes/$nome-$tamanho.webp'),"
    done
    echo "},"
  done
  echo "} satisfies Record<string, Record<40 | 44 | 56 | 96, ImageSourcePropType>>;"
} > "$registro"
npx prettier --log-level warn --write "$registro"
