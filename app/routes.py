"""Маршруты REST API: здоровье сервиса, каталог бренда и оформление заказов."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.catalog import BOXES, FLAVORS, SHIPPING_COST, get_catalog
from app.config import settings
from app.schemas import CatalogResponse, OrderCreateRequest, OrderResponse

router = APIRouter(prefix="/api", tags=["razryad-api"])

_ORDERS_STORE: list[OrderResponse] = []


@router.get("/health")
def health_check() -> dict[str, str | int]:
    """Проверка работоспособности FastAPI-сервера."""
    return {
        "status": "ok",
        "brand": "РАЗРЯД",
        "flavors_count": len(FLAVORS),
        "orders_created": len(_ORDERS_STORE),
    }


@router.get("/catalog", response_model=CatalogResponse)
def read_catalog() -> CatalogResponse:
    """Отдаёт все данные бренда, вкусов, отзывов и наборов коробок."""
    return get_catalog()


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(payload: OrderCreateRequest) -> OrderResponse:
    """Валидирует параметры коробки и создаёт заказ с расчётом доставки."""
    box = next((b for b in BOXES if b.id == payload.box_id), None)
    if box is None:
        raise HTTPException(status_code=404, detail=f"Неизвестный набор коробок: {payload.box_id}")

    if payload.flavor_id == "mix":
        flavor_title = "Ассорти всех 4 вкусов"
    else:
        flavor = next((f for f in FLAVORS if f.id == payload.flavor_id), None)
        if flavor is None:
            raise HTTPException(status_code=404, detail=f"Неизвестный вкус: {payload.flavor_id}")
        flavor_title = flavor.name

    subtotal = box.price * payload.boxes_count
    shipping = 0 if subtotal >= settings.free_shipping_from else SHIPPING_COST
    total = subtotal + shipping
    cans_total = box.cans * payload.boxes_count
    order_number = f"RZ-{1040 + len(_ORDERS_STORE) + 1}"

    order = OrderResponse(
        order_number=order_number,
        box_title=box.title,
        cans_total=cans_total,
        flavor_title=flavor_title,
        boxes_count=payload.boxes_count,
        subtotal=subtotal,
        shipping=shipping,
        total=total,
        customer_name=payload.customer_name.strip(),
        delivery_city=payload.delivery_city.strip(),
        message=(
            f"Заказ {order_number} принят! {cans_total} ледяных банок «РАЗРЯД» ({flavor_title}) "
            f"готовим к отправке в г. {payload.delivery_city.strip()}."
        ),
    )
    _ORDERS_STORE.append(order)
    return order


@router.get("/orders", response_model=list[OrderResponse])
def list_orders() -> list[OrderResponse]:
    """Возвращает созданные за сессию заказы (удобно для отладки и проверки)."""
    return list(_ORDERS_STORE)
