#!/bin/bash
# Rebuild grid thumbnails used by photos.html.
# Originals stay in assets/photos/. Thumbnails are written to
# assets/photos/thumbs/ with the same relative path and a .jpg extension.
# Longest side is 1200px. photos.html should point src at the thumbnail
# and data-full at the original.

set -euo pipefail

cd "$(dirname "$0")/.."

find assets/photos -type f \( -iname '*.jpg' -o -iname '*.jpeg' \) ! -path 'assets/photos/thumbs/*' -print0 |
while IFS= read -r -d '' file; do
    rel="${file#assets/photos/}"
    out="assets/photos/thumbs/${rel%.*}.jpg"
    mkdir -p "$(dirname "$out")"
    sips -s format jpeg -s formatOptions 70 -Z 1200 "$file" --out "$out" >/dev/null
    echo "$out"
done
