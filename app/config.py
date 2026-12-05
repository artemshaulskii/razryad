"""Конфигурация путей и параметров сервера."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"


@dataclass(frozen=True)
class Settings:
    app_title: str = "РАЗРЯД — Крафтовая электро-газировка"
    app_version: str = "1.0.0"
    host: str = "127.0.0.1"
    port: int = 8000
    free_shipping_from: int = 2000


settings = Settings()
