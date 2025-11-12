#!/bin/bash
# Script to properly combine certificate and key for HAProxy

CERT_DIR="/etc/ssl/otveterans.net"
CERT_FILE="$CERT_DIR/cert.pem"
KEY_FILE="$CERT_DIR/key.pem"
OUTPUT_FILE="$CERT_DIR/otveterans.pem"

# Check if files exist
if [ ! -f "$CERT_FILE" ]; then
    echo "Error: Certificate file not found: $CERT_FILE"
    exit 1
fi

if [ ! -f "$KEY_FILE" ]; then
    echo "Error: Key file not found: $KEY_FILE"
    exit 1
fi

# Create combined PEM file with proper formatting
# Ensure there's a newline between cert and key
{
    cat "$CERT_FILE"
    echo ""
    cat "$KEY_FILE"
} > "$OUTPUT_FILE"

# Set proper permissions
chmod 600 "$OUTPUT_FILE"

echo "Certificate combined successfully: $OUTPUT_FILE"
echo "Verifying PEM format..."

# Verify the PEM file
if openssl x509 -in "$OUTPUT_FILE" -text -noout > /dev/null 2>&1; then
    echo "✓ Certificate is valid"
else
    echo "⚠ Warning: Could not verify certificate format"
fi

if openssl rsa -in "$OUTPUT_FILE" -check -noout > /dev/null 2>&1; then
    echo "✓ Private key is valid"
else
    echo "⚠ Warning: Could not verify private key format"
fi

