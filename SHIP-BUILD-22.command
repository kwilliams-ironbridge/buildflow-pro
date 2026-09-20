#!/bin/bash
set -e
cd "$(dirname "$0")"

echo "BuildFlow iOS Build 22 - launch-crash fix"
echo "========================================"

BUILD_NUMBER=$(grep '"buildNumber":' app.json | grep -o '"[^"]*"' | tail -1 | tr -d '"')
if [ "$BUILD_NUMBER" != "22" ]; then
  echo "ERROR: buildNumber is $BUILD_NUMBER, expected 22"
  exit 1
fi
echo "Build number confirmed: $BUILD_NUMBER"

if [ ! -f components/ProductionErrorBoundary.tsx ]; then
  echo "ERROR: components/ProductionErrorBoundary.tsx is missing"
  exit 1
fi
echo "Production error boundary present"

if grep -q 'EXPO_PUBLIC_SUPABASE_URL!' utils/supabase.ts; then
  echo "ERROR: utils/supabase.ts still throws on a missing env var"
  exit 1
fi
echo "Supabase launch-crash fix present"
echo ""

if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  bun install
fi

echo "Building for iOS production. This uploads to App Store Connect."
echo ""
eas build --platform ios --auto-submit

echo ""
echo "Build 22 submitted."
echo "NEXT: open build 22 in TestFlight BEFORE attaching it to version 1.0."
echo "On an iPad if you have one. Apple reviewed on an iPad Air 11-inch."
