#!/usr/bin/env bash
# Local dev MySQL on port 3307. Keep it running in its own terminal.
set -euo pipefail
cd "$(dirname "$0")"
DATA="$PWD/mysql-data"
BASE="$(dirname "$(dirname "$(command -v mysqld)")")"

[ -d "$DATA/mysql" ] || mysqld --no-defaults --initialize-insecure --basedir="$BASE" --datadir="$DATA"

# native password keeps PHP and phpMyAdmin working over plain TCP (dev only)
cat > /tmp/receipts-init.sql <<'SQL'
CREATE DATABASE IF NOT EXISTS receipts;
CREATE USER IF NOT EXISTS 'receipts'@'localhost' IDENTIFIED WITH mysql_native_password BY 'secret';
CREATE USER IF NOT EXISTS 'receipts'@'127.0.0.1' IDENTIFIED WITH mysql_native_password BY 'secret';
GRANT ALL ON receipts.* TO 'receipts'@'localhost';
GRANT ALL ON receipts.* TO 'receipts'@'127.0.0.1';
SQL

mysqld --no-defaults --basedir="$BASE" --datadir="$DATA" --port=3307 --bind-address=127.0.0.1 \
  --socket=/tmp/receipts-db.sock --mysqlx=OFF --mysql-native-password=ON \
  --init-file=/tmp/receipts-init.sql &
PID=$!
trap 'kill -TERM "$PID"' INT TERM
wait "$PID" || true
wait "$PID" 2>/dev/null || true
