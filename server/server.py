#!/usr/bin/env python3
"""Saylo Web Studio — 可选 FastAPI 后端

提供：
1. 静态文件服务（前端）
2. /api/health 健康检查
3. /api/llm 聊天代理（可选，走 OpenAI 兼容接口）
4. /api/tts 语音合成（演示：返回提示）
"""
import argparse
import json
import os
import urllib.request

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

try:
    from fastapi import FastAPI, Request
    from fastapi.responses import FileResponse, JSONResponse
    from fastapi.staticfiles import StaticFiles
    import uvicorn
    HAS_FASTAPI = True
except ImportError:
    HAS_FASTAPI = False

app = FastAPI(title="Saylo Web Studio")


@app.get("/api/health")
async def health():
    return {"ok": True, "name": "saylo-web", "version": "2.5.8", "premium": "unlocked"}


@app.post("/api/llm")
async def llm_proxy(req: Request):
    """聊天代理：把前端的对话请求转发到 OpenAI 兼容接口。
    未配置密钥时返回 400 提示前端走本地引擎。
    """
    body = await req.json()
    cfg = body.get("config", {})
    api_key = cfg.get("apiKey", os.environ.get("LLM_API_KEY", ""))
    base_url = (cfg.get("baseURL") or "https://api.openai.com/v1").rstrip("/")
    model = cfg.get("model") or "gpt-4o-mini"

    if not api_key:
        return JSONResponse({"error": "no_api_key"}, status_code=400)

    payload = {
        "model": model,
        "messages": body.get("messages", []),
        "temperature": 0.85,
        "max_tokens": 500,
    }
    data = json.dumps(payload).encode()
    req_ = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=data,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
    )
    try:
        with urllib.request.urlopen(req_, timeout=60) as resp:
            result = json.loads(resp.read().decode())
        return result
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=502)


@app.get("/api/tts")
async def tts_proxy(text: str = ""):
    """TTS 演示端点：Web Speech 原生支持时前端不经过这里。"""
    return {"text": text, "engine": "web-speech", "note": "浏览器原生 TTS"}


if HAS_FASTAPI:
    # 静态资源
    app.mount("/", StaticFiles(directory=str(ROOT), html=True), name="static")


def main():
    parser = argparse.ArgumentParser(description="Saylo Web Studio server")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--host", default="0.0.0.0")
    args = parser.parse_args()

    if not HAS_FASTAPI:
        print("[!] fastapi/uvicorn 未安装，回退到 http.server")
        os.chdir(ROOT)
        os.system(f"python3 -m http.server {args.port} --bind {args.host}")
        return

    print(f"Saylo Web Studio → http://{args.host}:{args.port}")
    uvicorn.run(app, host=args.host, port=args.port, log_level="warning")


if __name__ == "__main__":
    main()
