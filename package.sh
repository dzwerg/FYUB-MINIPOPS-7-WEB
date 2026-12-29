#!/bin/sh
set -eu
zip -X -q FYUB-FTP.zip index.html style.css app.js data.js files.js engine.js worklet.js pops.wasm LICENSE THIRD-PARTY.md libpops/LICENSE
unzip -t FYUB-FTP.zip
