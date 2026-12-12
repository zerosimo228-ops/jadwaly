#!/usr/bin/env bash
set -euo pipefail
RES="android/app/src/main/res"
mkdir -p "$RES"
for d in mipmap-mdpi mipmap-hdpi mipmap-xhdpi mipmap-xxhdpi mipmap-xxxhdpi mipmap-anydpi-v26 drawable values; do mkdir -p "$RES/$d"; done
cp android-res/mipmap-mdpi/* "$RES/mipmap-mdpi/"
cp android-res/mipmap-hdpi/* "$RES/mipmap-hdpi/"
cp android-res/mipmap-xhdpi/* "$RES/mipmap-xhdpi/"
cp android-res/mipmap-xxhdpi/* "$RES/mipmap-xxhdpi/"
cp android-res/mipmap-xxxhdpi/* "$RES/mipmap-xxxhdpi/"
cp android-res/mipmap-anydpi-v26/* "$RES/mipmap-anydpi-v26/"
cp android-res/drawable/* "$RES/drawable/"
cp android-res/values/* "$RES/values/"
