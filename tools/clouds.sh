#!/bin/sh
set -eu
clang++ -std=c++17 -O3 -ffast-math tools/clouds.cpp -o /tmp/cottonvol
/tmp/cottonvol > /tmp/cotton.pam
cwebp -q 96 -alpha_q 98 /tmp/cotton.pam -o assets/volume.webp
