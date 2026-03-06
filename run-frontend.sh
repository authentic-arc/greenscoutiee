#!/bin/sh
# Run GreenCharge Scout frontend from project root.
cd "$(dirname "$0")/frontend" || exit 1
npm install
npm run dev
