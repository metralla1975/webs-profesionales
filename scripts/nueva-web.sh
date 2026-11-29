#!/usr/bin/env bash
# Crea un proyecto nuevo a partir de plantilla/
# Uso: ./scripts/nueva-web.sh <slug> ["Nombre del negocio"] [--sin-instalar]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SLUG="${1:-}"
NAME="${2:-$SLUG}"
INSTALL=1
[[ "${*}" == *"--sin-instalar"* ]] && INSTALL=0

if [[ -z "$SLUG" || ! "$SLUG" =~ ^[a-z0-9][a-z0-9-]*$ ]]; then
  echo "Uso: $0 <slug-en-minusculas> [\"Nombre del negocio\"] [--sin-instalar]" >&2
  exit 1
fi

DEST="$ROOT/proyectos/$SLUG"
if [[ -e "$DEST" ]]; then
  echo "✗ Ya existe $DEST — no se sobrescribe nada." >&2
  exit 1
fi

mkdir -p "$DEST"
# Copia la plantilla sin artefactos
(cd "$ROOT/plantilla" && tar cf - --exclude=./node_modules --exclude=./.next --exclude=./auditoria --exclude=./tsconfig.tsbuildinfo --exclude=./next-env.d.ts --exclude='./.env' --exclude='./.env.local' .) | tar xf - -C "$DEST"

cd "$DEST"
npm pkg set name="$SLUG" >/dev/null
# Nombre del negocio en la configuración (el resto de datos se rellena a mano)
NAME_ESC=$(printf '%s' "$NAME" | sed 's/[\/&"]/\\&/g')
sed -i.bak "s/^  name: \"Lumbre\",/  name: \"$NAME_ESC\", \/\/ TODO(cliente): revisar todos los datos/" src/config/site.ts && rm -f src/config/site.ts.bak
cp .env.example .env.local

mkdir -p docs
cat > docs/brief.md <<BRIEF
# Brief — $NAME

> Rellenar antes de diseñar. Lo que falte, marcar como TODO(cliente).

- **Negocio / sector:**
- **Ubicación y zona de influencia:**
- **Público objetivo:**
- **Objetivo principal de la web** (reservas, llamadas, WhatsApp, presupuestos, ventas):
- **CTA principal / secundaria:**
- **Diferenciales reales** (qué hacen mejor que la competencia):
- **Tono de voz** (3 adjetivos):
- **Identidad existente** (logo, colores, tipografías, fotos):
- **Competidores / referencias que les gustan y por qué:**
- **Páginas necesarias:**
- **Funcionalidades** (reservas, carta, galería, tienda, blog, multidioma, mapa):
- **Dominio y hosting:**
- **Datos legales** (razón social, CIF, email de privacidad):
BRIEF

echo "✓ Proyecto creado en proyectos/$SLUG"
if [[ $INSTALL -eq 1 ]]; then
  npm install --no-audit --no-fund
fi
cat <<MSG

Siguientes pasos:
  1. Rellena proyectos/$SLUG/docs/brief.md
  2. Edita proyectos/$SLUG/src/config/site.ts (datos reales) y .env.local
  3. Sustituye las imágenes de src/assets/images por fotos del negocio
  4. cd proyectos/$SLUG && npm run dev
  (o en Claude Code: /nueva-web $SLUG)
MSG
