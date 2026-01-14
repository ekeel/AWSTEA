#!/bin/bash

# Build script for AWSTEA backend Lambda functions

set -e

echo "Building AWSTEA Backend..."

# Navigate to backend directory
cd "$(dirname "$0")/../backend"

# Install dependencies
echo "Installing dependencies..."
npm ci

# Run TypeScript compiler
echo "Compiling TypeScript..."
npm run build

# Create dist directory for Lambda packages
mkdir -p dist/lambda-packages

# Package each Lambda function
echo "Packaging Lambda functions..."

# List of Lambda functions to package
FUNCTIONS=(
    "create-request"
    "approve-request"
    "grant-access"
    "revoke-access"
    "schedule-trigger"
    "list-requests"
    "get-eligibility"
)

for func in "${FUNCTIONS[@]}"; do
    echo "Packaging $func..."
    
    # Create temp directory for this function
    mkdir -p "dist/lambda-packages/$func"
    
    # Copy compiled code
    cp -r dist/functions/"$func".js "dist/lambda-packages/$func"/index.js
    cp -r dist/shared dist/types "dist/lambda-packages/$func"/ 2>/dev/null || true
    
    # Copy node_modules (production only)
    cp -r node_modules "dist/lambda-packages/$func"/
    
    # Remove dev dependencies to reduce size
    cd "dist/lambda-packages/$func"
    npm prune --production 2>/dev/null || true
    cd ../../..
    
    # Create zip file
    cd "dist/lambda-packages/$func"
    zip -r "../$func.zip" . -q
    cd ../../..
    
    echo "✓ $func packaged successfully"
done

echo ""
echo "Build complete! Lambda packages are in backend/dist/lambda-packages/"
echo ""
echo "Next steps:"
echo "1. Deploy infrastructure: cd infrastructure && terragrunt run-all apply"
echo "2. Upload Lambda packages to S3 or deploy directly"
