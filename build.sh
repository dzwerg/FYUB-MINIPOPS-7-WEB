#!/bin/sh
set -eu
"${ZIG:-zig}" cc -target wasm32-wasi -mexec-model=reactor -O3 -DLIBPOPS_EXTRA -DLIBPOPS_FX_REVERB -Ilibpops/include -Ilibpops/src bridge.c libpops/src/*.c -o pops.wasm
