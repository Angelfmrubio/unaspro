#!/bin/bash
set -e
cd /workspace/unaspro/assets

SRC_B=/downloads/image-b8d4bd82.jpg   # logo negro sobre blanco
SRC_W=/downloads/image-fa90546d.jpg   # logo blanco sobre negro

# --- version negra: alfa opaco donde hay tinta ---
magick "$SRC_B" -colorspace gray -auto-level -negate -threshold 72% -blur 0x0.5 mask-negro.png
magick "$SRC_B" -colorspace gray mask-negro.png -alpha off -compose CopyOpacity -composite -trim +repage logo-lockup.png

# --- marca sola (monograma EN) ---
magick "$SRC_B" -crop 1024x470+0+180 +repage /tmp/marca-b.jpg
magick /tmp/marca-b.jpg -colorspace gray -auto-level -negate -threshold 72% -blur 0x0.5 /tmp/mask-marca.png
magick /tmp/marca-b.jpg -colorspace gray /tmp/mask-marca.png -alpha off -compose CopyOpacity -composite -trim +repage logo-mark.png

# --- version blanca para fondo oscuro ---
magick "$SRC_W" -colorspace gray -auto-level -threshold 30% -blur 0x0.5 mask-blanco.png
magick "$SRC_W" -colorspace gray mask-blanco.png -alpha off -compose CopyOpacity -composite -trim +repage logo-blanco.png

identify -format '%f %wx%h %[channels]\n' logo-lockup.png logo-mark.png logo-blanco.png
