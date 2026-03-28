#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if ! command -v node &>/dev/null; then
  echo "Install Node.js 18+ from https://nodejs.org"
  exit 1
fi
if [[ ! -d node_modules ]]; then
  echo "First-time setup: npm install"
  npm install
fi
if [[ ! -f .env ]]; then
  echo "ERROR: No .env file. Copy env.example.txt to .env and fill in values."
  exit 1
fi
exec node index.js
