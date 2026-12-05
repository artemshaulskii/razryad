"""Тесты FastAPI-бэкенда: статика, каталог бренда, расчёт доставки и создание заказов."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["brand"] == "РАЗРЯД"
    assert payload["flavors_count"] >= 3


def test_catalog_structure() -> None:
    response = client.get("/api/catalog")
    assert response.status_code == 200
    data = response.json()

    brand = data["brand"]
    assert brand["name"] == "РАЗРЯД"
    assert len(brand["motto"]) > 10
    assert len(brand["story"]["paragraphs"]) >= 2
    assert len(brand["story"]["metrics"]) >= 3

    flavors = data["flavors"]
    assert len(flavors) == 4
    for flavor in flavors:
        assert flavor["neon"].startswith("#")
        assert len(flavor["notes"]) >= 3

    assert len(data["reviews"]) >= 3
    assert len(data["boxes"]) == 3


def test_static_frontend_served() -> None:
    index_res = client.get("/")
    assert index_res.status_code == 200
    assert "webgl-stage" in index_res.text
    assert "РАЗРЯД" in index_res.text

    for asset_path in [
        "/styles/variables.css",
        "/styles/layout.css",
        "/styles/components.css",
        "/js/main.js",
        "/js/scene/canModel.js",
        "/js/scene/droplets.js",
    ]:
        asset_res = client.get(asset_path)
        assert asset_res.status_code == 200, f"Не отдаётся статика {asset_path}"


def test_order_creation_and_free_shipping() -> None:
    # 1. Малая коробка (790 ₽ < 2000 ₽) -> доставка 290 ₽
    res_small = client.post(
        "/api/orders",
        json={
            "box_id": "box-6",
            "flavor_id": "electro-lime",
            "boxes_count": 1,
            "customer_name": "Иван",
            "customer_contact": "@ivan_test",
            "delivery_city": "Казань",
        },
    )
    assert res_small.status_code == 201
    small = res_small.json()
    assert small["cans_total"] == 6
    assert small["subtotal"] == 790
    assert small["shipping"] == 290
    assert small["total"] == 1080
    assert small["order_number"].startswith("RZ-")

    # 2. Большой ящик 24 банки (2590 ₽ >= 2000 ₽) + ассорти -> бесплатная доставка
    res_large = client.post(
        "/api/orders",
        json={
            "box_id": "box-24",
            "flavor_id": "mix",
            "boxes_count": 1,
            "customer_name": "Мария",
            "customer_contact": "+7 999 000-11-22",
            "delivery_city": "Москва",
        },
    )
    assert res_large.status_code == 201
    large = res_large.json()
    assert large["cans_total"] == 24
    assert large["shipping"] == 0
    assert large["total"] == 2590
    assert "Ассорти" in large["flavor_title"]


def test_order_validation_errors() -> None:
    bad_box = client.post(
        "/api/orders",
        json={
            "box_id": "unknown-box",
            "flavor_id": "electro-lime",
            "boxes_count": 1,
            "customer_name": "Тест",
            "customer_contact": "+79991112233",
            "delivery_city": "Пермь",
        },
    )
    assert bad_box.status_code == 404

    bad_qty = client.post(
        "/api/orders",
        json={
            "box_id": "box-12",
            "flavor_id": "electro-lime",
            "boxes_count": 0,
            "customer_name": "Тест",
            "customer_contact": "+79991112233",
            "delivery_city": "Пермь",
        },
    )
    assert bad_qty.status_code == 422
