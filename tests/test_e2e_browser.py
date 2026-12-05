"""Браузерный E2E-тест на Playwright: проверка 3D-сцены, полёта банки по скроллу и заказа."""

from __future__ import annotations

import socket
import threading
import time
from typing import Iterator

import pytest
import uvicorn
from playwright.sync_api import sync_playwright

from app.main import app


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


@pytest.fixture(scope="module")
def live_server_url() -> Iterator[str]:
    port = _find_free_port()
    config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning")
    server = uvicorn.Server(config)
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()

    deadline = time.time() + 10
    while not server.started and time.time() < deadline:
        time.sleep(0.05)

    yield f"http://127.0.0.1:{port}"

    server.should_exit = True
    thread.join(timeout=5)


def test_landing_3d_can_flight_and_checkout(live_server_url: str) -> None:
    page_errors: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--enable-webgl",
                "--ignore-gpu-blocklist",
            ],
        )
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()
        page.on("pageerror", lambda exc: page_errors.append(str(exc)))

        page.goto(live_server_url, wait_until="networkidle")
        page.wait_for_selector("body[data-ready='true']", timeout=15000)
        page.wait_for_timeout(450)

        assert page_errors == [], f"Ошибки JS на странице: {page_errors}"
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")

        # 1. Проверяем начальную позу банки в Hero (справа)
        hero_pose = page.evaluate("window.__RAZRYAD_READY__.getCanPose()")
        assert hero_pose["x"] > 1.2, f"В Hero банка должна быть справа, получено: {hero_pose}"

        # 2. Прокручиваем к секции Истории (#story) -> банка перелетает влево
        page.evaluate("document.querySelector('#story').scrollIntoView({ behavior: 'instant' })")
        page.wait_for_timeout(650)
        story_pose = page.evaluate("window.__RAZRYAD_READY__.getCanPose()")
        assert story_pose["x"] < -1.0, f"В Истории банка должна перелететь влево, получено: {story_pose}"

        # 3. Прокручиваем в середину секции Вкусов (#flavors) -> банка справа и повернулась по Y
        page.evaluate(
            """() => {
              const el = document.querySelector('#flavors');
              const top = el.getBoundingClientRect().top + window.scrollY;
              window.scrollTo(0, top + el.offsetHeight * 0.45);
            }"""
        )
        page.wait_for_timeout(700)
        flavors_pose = page.evaluate("window.__RAZRYAD_READY__.getCanPose()")
        assert flavors_pose["x"] > 1.0
        assert flavors_pose["ry"] > 5.0, "Банка должна вращаться при прокрутке вкусов"

        # 4. Переходим к покупке коробки (#buy): банка в центре, открывает клапан и пускает пузырьки
        page.evaluate("document.querySelector('#buy').scrollIntoView({ behavior: 'instant' })")
        page.wait_for_timeout(850)
        buy_pose = page.evaluate("window.__RAZRYAD_READY__.getCanPose()")
        open_progress = page.evaluate("window.__RAZRYAD_READY__.getCanOpenProgress()")
        fizz_count = page.evaluate("window.__RAZRYAD_READY__.getActiveFizzCount()")
        assert abs(buy_pose["x"]) < 0.85, f"В секции покупки банка должна быть по центру, получено: {buy_pose}"
        assert open_progress > 0.5, f"Крышка банки должна открыться в конце сайта, получено: {open_progress}"
        assert fizz_count > 0, f"Из открытой банки должны вылетать пузырьки, получено: {fizz_count}"

        page.fill("#orderName", "Артём")
        page.fill("#orderContact", "+7 999 555-44-33")
        page.fill("#orderCity", "Екатеринбург")
        page.click("#submitOrderBtn")

        page.wait_for_selector("#orderResult:not([hidden])", timeout=5000)
        result_text = page.locator("#orderResult").inner_text()
        assert "RZ-" in result_text

        assert page_errors == [], f"Ошибки JS после взаимодействий: {page_errors}"
        page.close()

        # 5. Мобильный экран (390x844): отсутствие горизонтального скролла и ошибок
        mob_ctx = browser.new_context(viewport={"width": 390, "height": 844})
        mob_page = mob_ctx.new_page()
        mob_page.on("pageerror", lambda exc: page_errors.append(str(exc)))
        mob_page.goto(live_server_url, wait_until="networkidle")
        mob_page.wait_for_selector("body[data-ready='true']", timeout=15000)
        assert mob_page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        assert page_errors == []
        browser.close()
