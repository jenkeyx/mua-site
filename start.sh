#!/bin/sh
cd "$(dirname "$0")/site" || exit 1
PORT="${PORT:-8080}"
echo "Сайт: http://localhost:$PORT  (в сети: http://IP-этого-компьютера:$PORT)"
echo "Остановить: Ctrl+C"
exec python3 -m http.server "$PORT"
