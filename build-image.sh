#!/bin/bash
set -e
docker build -t petpal:latest . || { echo "Build failed"; exit 1; }
echo "Build OK"; docker images petpal
docker rm -f petpal 2>/dev/null || true
docker run -d --name petpal -p 8080:80 petpal:latest
echo "Running at http://localhost:8080"