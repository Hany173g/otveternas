#!/bin/bash
# Quick script to kill Next.js server on port 3000

echo "Killing Next.js server on port 3000..."

# Find the PID
PID=$(sudo ss -tulpn | grep :3000 | grep -oP 'pid=\K[0-9]+' | head -1)

if [ -z "$PID" ]; then
  echo "No process found on port 3000"
  exit 0
fi

echo "Found process PID: $PID"
echo "Killing process..."

sudo kill -9 $PID

sleep 1

# Verify it's gone
if sudo ss -tulpn | grep :3000 > /dev/null; then
  echo "Warning: Process may still be running"
else
  echo "✓ Port 3000 is now free"
fi

