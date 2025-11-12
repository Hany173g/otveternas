#!/bin/bash
# Script to find and kill process using port 3000

echo "Finding process using port 3000..."
PID=$(lsof -ti:3000)

if [ -z "$PID" ]; then
  echo "No process found using port 3000"
  exit 0
fi

echo "Process found: PID $PID"
echo "Process details:"
ps -p $PID -o pid,user,cmd

echo ""
read -p "Kill this process? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
  kill -9 $PID
  echo "Process killed"
else
  echo "Process not killed"
fi

