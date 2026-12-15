#!/usr/bin/env bash
set -e

cd "$(dirname "$0")/.."

OUT_DIR="public/textures"
TMP_DIR="$(mktemp -d)"

mkdir -p "$OUT_DIR"

echo "Downloading planet and sky textures..."
curl -fL --retry 2 -A "Mozilla/5.0" \
  -o "$OUT_DIR/planet_earth_daymap.jpg" \
  "https://www.solarsystemscope.com/textures/download/2k_earth_daymap.jpg"

curl -fL --retry 2 -A "Mozilla/5.0" \
  -o "$OUT_DIR/sky_stars_milky_way.jpg" \
  "https://www.solarsystemscope.com/textures/download/2k_stars_milky_way.jpg"

echo "Downloading MetalPlates006..."
curl -fL --retry 2 -A "Mozilla/5.0" \
  -o "$TMP_DIR/metal.zip" \
  "https://ambientcg.com/get?file=MetalPlates006_1K-JPG.zip"
unzip -o -q "$TMP_DIR/metal.zip" -d "$TMP_DIR/metal"

cp "$(find "$TMP_DIR/metal" -iname "*_Color*.jpg" | head -n 1)" "$OUT_DIR/metal_color.jpg"
cp "$(find "$TMP_DIR/metal" -iname "*_NormalGL*.jpg" | head -n 1)" "$OUT_DIR/metal_normal.jpg"
cp "$(find "$TMP_DIR/metal" -iname "*_Roughness*.jpg" | head -n 1)" "$OUT_DIR/metal_roughness.jpg"
cp "$(find "$TMP_DIR/metal" -iname "*_Metalness*.jpg" | head -n 1)" "$OUT_DIR/metal_metalness.jpg"

echo "Downloading Rock030..."
curl -fL --retry 2 -A "Mozilla/5.0" \
  -o "$TMP_DIR/rock.zip" \
  "https://ambientcg.com/get?file=Rock030_1K-JPG.zip"
unzip -o -q "$TMP_DIR/rock.zip" -d "$TMP_DIR/rock"

cp "$(find "$TMP_DIR/rock" -iname "*_Color*.jpg" | head -n 1)" "$OUT_DIR/rock_color.jpg"
cp "$(find "$TMP_DIR/rock" -iname "*_NormalGL*.jpg" | head -n 1)" "$OUT_DIR/rock_normal.jpg"
cp "$(find "$TMP_DIR/rock" -iname "*_Roughness*.jpg" | head -n 1)" "$OUT_DIR/rock_roughness.jpg"

rm -rf "$TMP_DIR"

ls -lh "$OUT_DIR"
echo "Done."
