"""Pydantic v2 response schemas & query parameter types cho Product REST API (`/api/v1`).

Ánh xạ tường minh từ PostgreSQL ORM (`snake_case`) sang hợp đồng Frontend TypeScript
(`frontend/src/types/coffee.ts`) để bảo đảm tương thích 100% ở Giai đoạn 5A:
- `product_variants.price_vnd` -> `price` (VND integer)
- `products.origin_label` -> `origin`
- `products.bean_type_label` -> `beanType`
- `categories.slug` -> `categorySlug`
- `grind_options.code` -> `grindOptions[].id`
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

RoastLevel = Literal["light", "medium", "dark"]
CoffeeFormat = Literal["whole_bean", "ground"]
BrewMethodId = Literal["phin", "espresso", "pour_over", "cold_brew"]
GrindOptionId = Literal["whole_bean", "phin", "espresso", "pour_over", "cold_brew"]
OriginCode = Literal["cau-dat", "buon-ma-thuot", "son-la", "khe-sanh", "dak-lak"]
BeanTypeFilter = Literal["robusta", "arabica", "blend"]
CategorySlug = Literal[
    "ca-phe-hat",
    "rang-xay-pha-phin",
    "rang-xay-pha-may",
    "rang-xay-pour-over",
]
StockFilter = Literal["all", "in_stock"]
CatalogSortOption = Literal["default", "price_asc", "price_desc"]


@dataclass(frozen=True, slots=True)
class ProductListFilters:
    """Tập tham số lọc, tìm kiếm, sắp xếp và phân trang cho `list_products`."""

    q: str | None = None
    origin: OriginCode | None = None
    bean: BeanTypeFilter | None = None
    format: CoffeeFormat | None = None
    roast: RoastLevel | None = None
    brew: BrewMethodId | None = None
    stock: StockFilter = "all"
    sort: CatalogSortOption = "default"
    featured: bool | None = None
    category: CategorySlug | None = None
    limit: int | None = None
    offset: int = 0


class CategoryOut(BaseModel):
    """Danh mục trưng bày cà phê — khớp 1:1 với `CoffeeCategory` trên Frontend."""

    model_config = ConfigDict(extra="forbid")

    id: int
    slug: CategorySlug
    name: str
    formatLabel: str
    shortDescription: str
    recommendedFor: str


class ProductVariantOut(BaseModel):
    """Biến thể khối lượng đóng gói — khớp 1:1 với `ProductVariant` trên Frontend."""

    model_config = ConfigDict(extra="forbid")

    id: int
    sku: str
    weightGrams: Literal[250, 500, 1000]
    price: int = Field(description="Đơn giá tham khảo tính bằng số nguyên VND.")
    stockQuantity: int


class GrindOptionOut(BaseModel):
    """Tùy chọn dạng hạt / độ xay — dùng `code` làm `id` khớp `GrindOptionId` trên Frontend."""

    model_config = ConfigDict(extra="forbid")

    id: GrindOptionId
    label: str
    hint: str
    isDefault: bool


class ProductOut(BaseModel):
    """Thông tin chi tiết 1 dòng cà phê — khớp `CoffeeProduct` và bổ sung metadata chuẩn hóa."""

    model_config = ConfigDict(extra="forbid")

    id: int
    slug: str
    name: str
    categorySlug: CategorySlug
    format: CoffeeFormat
    origin: str
    originCodes: list[OriginCode]
    beanCategory: BeanTypeFilter
    beanType: str
    processMethod: str
    roastLevel: RoastLevel
    roastLabel: str
    acidityScore: Literal[1, 2, 3, 4, 5]
    bitternessScore: Literal[1, 2, 3, 4, 5]
    bodyScore: Literal[1, 2, 3, 4, 5]
    flavorNotes: list[str]
    recommendedBrews: list[BrewMethodId]
    shortDescription: str
    imageUrl: str
    imageAlt: str
    imageCaption: str
    imageWidth: int
    imageHeight: int
    isFeatured: bool
    badgeText: str | None = None
    lowestPrice: int = Field(description="Giá thấp nhất (VND) trong các biến thể đang hoạt động.")
    isOutOfStock: bool
    variants: list[ProductVariantOut]
    grindOptions: list[GrindOptionOut]


class ProductListOut(BaseModel):
    """Phản hồi danh sách sản phẩm gồm mảng `items` và tổng `total` trước phân trang."""

    model_config = ConfigDict(extra="forbid")

    items: list[ProductOut]
    total: int
