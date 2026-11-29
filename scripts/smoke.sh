#!/bin/sh
# Build, serve with vite preview, run the browser smoke test.
set -e
npm run build --silent
./node_modules/.bin/vite preview --port 4173 --strictPort >/dev/null 2>&1 &
PID=$!
trap 'kill $PID' EXIT
for i in $(seq 50); do curl -s localhost:4173 >/dev/null && break; sleep 0.1; done
mkdir -p out
npx tsx scripts/smoke.ts 'http://localhost:4173/?preset=Init'
