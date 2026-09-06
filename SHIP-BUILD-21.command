#!/bin/bash

set -e

echo "🚀 BuildFlow iOS Build 21 - Submitting to App Store"
echo "=================================================="

# Verify build number is 21
BUILD_NUMBER=$(grep '"buildNumber":' app.json | grep -o '"[^"]*"' | tail -1 | tr -d '"')
if [ "$BUILD_NUMBER" != "21" ]; then
  echo "❌ ERROR: buildNumber is $BUILD_NUMBER, expected 21"
  exit 1
fi

echo "✅ Build number confirmed: $BUILD_NUMBER"
echo ""

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  bun install
fi

echo ""
echo "🏗️  Building for iOS production..."
echo "This will submit to App Store Connect automatically."
echo ""

# Build and submit to App Store
eas build --platform ios --auto-submit

echo ""
echo "✅ Build 21 submitted to App Store!"
echo "📱 Monitor submission status in App Store Connect"
