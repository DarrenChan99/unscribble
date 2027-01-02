#!/bin/sh
# Builds the core and packs it into engine/core.wasm.mjs, so nobody else needs Rust.
set -e; cd "$(dirname "$0")"
RUSTFLAGS="-C target-feature=+simd128,+bulk-memory" cargo build --release --target wasm32-unknown-unknown
node -e 'const b = require("fs").readFileSync("target/wasm32-unknown-unknown/release/pen_core.wasm"); require("fs").writeFileSync("../engine/core.wasm.mjs", `// Built from core/src/lib.rs by core/build.sh. Do not edit.\nexport default "${b.toString("base64")}";\n`); console.log(Math.round(b.length / 1024) + " KB")'
