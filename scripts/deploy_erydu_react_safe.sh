#!/usr/bin/env bash
set -euo pipefail
SRC=/path/to/local/workspace/web-deploy/dist
LIVE=/path/to/local/workspace/public_html
VERSION=$(python3 -c "import json; print(json.load(open('/path/to/local/workspace/web-deploy/src/visuals/eryduVisualManifest.json'))['version'])")
[ -f "$SRC/index.html" ] || { echo "Missing tested React build"; exit 1; }
[ -s "$SRC/erydu3d/bundled/$VERSION/icons/heart.webp" ] || { echo "Missing 3D bundle"; exit 1; }
[ -s "$SRC/erydu3d/bundled/$VERSION/emoji/2764-fe0f.webp" ] || { echo "Missing emoji"; exit 1; }
[ -s "$SRC/assets/$(sed -n 's/.*src="\/assets\/\([^"]*\)".*/\1/p' "$SRC/index.html" | head -1)" ] || { echo "Missing entry bundle"; exit 1; }
stamp=$(date +%Y%m%d-%H%M%S)
BACKUP="/path/to/local/workspace/backups/react-hybrid-$stamp"
mkdir -p "$BACKUP"
cp -p "$LIVE/index.html" "$BACKUP/index.html"
printf 'Old web entry backed up to %s\n' "$BACKUP/index.html"
# Add versioned files without deleting existing hashed assets: open tabs keep working.
rsync -a --ignore-existing "$SRC/" "$LIVE/"
for path in \
  "$LIVE/erydu3d/bundled/$VERSION/icons/heart.webp" \
  "$LIVE/erydu3d/bundled/$VERSION/emoji/2764-fe0f.webp"; do
  test -s "$path"
done
# Atomic HTML pointer switch only after assets are on disk.
cp "$SRC/index.html" "$LIVE/.erydu-next-index-$stamp"
mv -f "$LIVE/.erydu-next-index-$stamp" "$LIVE/index.html"
echo "DEPLOYED_REACT_INDEX"
echo "BACKUP=$BACKUP/index.html"
grep -o '/assets/index-[a-zA-Z0-9_\-]*\.js' "$LIVE/index.html" | head -1
