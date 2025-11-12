#!/bin/bash
# Script to find and kill process using port 3000

echo "Finding process using port 3000..."

# Try multiple methods to find the process
echo "Method 1: lsof"
lsof -i :3000 || echo "lsof found nothing"

echo ""
echo "Method 2: netstat"
netstat -tulpn | grep :3000 || echo "netstat found nothing"

echo ""
echo "Method 3: ss"
ss -tulpn | grep :3000 || echo "ss found nothing"

echo ""
echo "Method 4: fuser"
fuser 3000/tcp 2>/dev/null || echo "fuser found nothing"

echo ""
echo "Checking for Node.js processes..."
ps aux | grep -i node | grep -v grep || echo "No Node.js processes found"

echo ""
echo "Checking for Next.js processes..."
ps aux | grep -i next | grep -v grep || echo "No Next.js processes found"

echo ""
echo "Checking for PM2 processes..."
pm2 list 2>/dev/null || echo "PM2 not running or not installed"

echo ""
echo "Checking for systemd services..."
systemctl list-units | grep -i otv || echo "No OTV systemd services found"

# Try to kill using lsof
PID=$(lsof -ti:3000 2>/dev/null)
if [ ! -z "$PID" ]; then
  echo ""
  echo "Found process with PID: $PID"
  echo "Process details:"
  ps -p $PID -o pid,user,cmd 2>/dev/null || echo "Process details unavailable"
  
  echo ""
  read -p "Kill this process? (y/n) " -n 1 -r
  echo ""
  
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    kill -9 $PID 2>/dev/null
    echo "Process killed"
    sleep 1
    echo "Verifying port is free..."
    lsof -i :3000 || echo "Port 3000 is now free"
  else
    echo "Process not killed"
  fi
else
  echo ""
  echo "No process found using lsof. Trying to kill all Node processes..."
  echo "WARNING: This will kill ALL Node.js processes!"
  read -p "Continue? (y/n) " -n 1 -r
  echo ""
  
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    pkill -9 node
    echo "All Node.js processes killed"
    sleep 2
    echo "Verifying port is free..."
    lsof -i :3000 || echo "Port 3000 should be free now"
  fi
fi

