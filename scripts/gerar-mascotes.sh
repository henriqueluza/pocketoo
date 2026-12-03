#!/usr/bin/env bash
# Regera os mascotes do app a partir de docs/design/mascotes (PNG 512 px). Precisa de cwebp.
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
