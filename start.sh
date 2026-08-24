#!/usr/bin/env bash
# Saylo Web Studio — 启动脚本
set -e
cd "$(dirname "$0")"

PORT="${1:-8000}"

echo "Saylo Web Studio · 虚拟 AI 女友 · 高级版"
echo "http://localhost:${PORT}"

# 有后端则用 FastAPI（LLM 代理 / 静态服务），否则纯前端
if [ -f server/server.py ] && python3 -c "import fastapi, uvicorn" 2>/dev/null; then
  exec python3 server/server.py --port "${PORT}"
else
  exec python3 -m http.server "${PORT}" --bind 0.0.0.0
fi
