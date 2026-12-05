"""Pydantic-схемы данных каталога, вкусов, отзывов и заказов."""

from __future__ import annotations

from pydantic import BaseModel, Field


class StoryMetric(BaseModel):
    value: str
    unit: str
    label: str


class BrandStory(BaseModel):
    eyebrow: str
    headline: str
    paragraphs: list[str]
    metrics: list[StoryMetric]


class BrandInfo(BaseModel):
    name: str
    code: str
    founded_year: int
    city: str
    motto: str
    hero_kicker: str
    hero_lead: str
    volume_ml: int
    story: BrandStory


class FlavorItem(BaseModel):
    id: str
    code: str
    index_label: str
    name: str
    stamp: str
    tagline: str
    description: str
    notes: list[str]
    kcal: int
    caffeine_mg: int
    co2_gl: float
    neon: str
    secondary: str
    can_base: str
    bg_glow: str


class ReviewItem(BaseModel):
    id: str
    author: str
    city: str
    role: str
    flavor_name: str
    rating: int = Field(ge=1, le=5)
    quote: str


class BoxPack(BaseModel):
    id: str
    cans: int
    title: str
    subtitle: str
    price: int
    old_price: int | None = None
    badge: str | None = None


class CatalogResponse(BaseModel):
    brand: BrandInfo
    flavors: list[FlavorItem]
    reviews: list[ReviewItem]
    boxes: list[BoxPack]
    free_shipping_from: int
    shipping_cost: int


class OrderCreateRequest(BaseModel):
    box_id: str = Field(..., description="ID выбранного набора коробок")
    flavor_id: str = Field(..., description="ID вкуса или 'mix' для ассорти")
    boxes_count: int = Field(default=1, ge=1, le=20, description="Количество коробок")
    customer_name: str = Field(..., min_length=2, max_length=80)
    customer_contact: str = Field(..., min_length=5, max_length=120)
    delivery_city: str = Field(default="Москва", min_length=2, max_length=80)


class OrderResponse(BaseModel):
    order_number: str
    box_title: str
    cans_total: int
    flavor_title: str
    boxes_count: int
    subtotal: int
    shipping: int
    total: int
    customer_name: str
    delivery_city: str
    message: str
