#!/usr/bin/env python3
"""Точка быстрого запуска локального сервера РАЗРЯД на FastAPI.

Если скрипт запущен системным `python3 run.py` без активированного окружения,
он автоматически перезапускает себя через локальный `.venv/bin/python`.
"""

from __future__ import annotations

import argparse
import os
from pathlib import Path
import sys

try:
    import uvicorn
except ModuleNotFoundError:
    venv_dir = Path(__file__).resolve().parent / ".venv"
    venv_python = venv_dir / "bin" / "python"
    if venv_python.exists() and Path(sys.prefix).resolve() != venv_dir.resolve():
        os.execv(str(venv_python), [str(venv_python), str(Path(__file__).resolve()), *sys.argv[1:]])
    raise SystemExit(
        "Не найден пакет uvicorn. Создайте окружение или запустите:\n"
        "  .venv/bin/python run.py"
    )

from app.config import settings


def main() -> None:
    parser = argparse.ArgumentParser(description="Запуск лендинга газировки РАЗРЯД (FastAPI)")
    parser.add_argument("--host", default=settings.host, help="Хост сервера (по умолчанию 127.0.0.1)")
    parser.add_argument("--port", type=int, default=settings.port, help="Порт сервера (по умолчанию 8000)")
    parser.add_argument("--no-reload", action="store_true", help="Отключить автоперезагрузку при изменении кода")
    args = parser.parse_args()

    print(f"\n  РАЗРЯД 3D Landing -> http://{args.host}:{args.port}")
    print(f"  Swagger API Docs  -> http://{args.host}:{args.port}/docs\n")

    uvicorn.run(
        "app.main:app",
        host=args.host,
        port=args.port,
        reload=not args.no_reload,
    )


if __name__ == "__main__":
    main()
