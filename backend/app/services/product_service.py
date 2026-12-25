"""Lớp nghiệp vụ truy vấn danh mục & sản phẩm cà phê từ PostgreSQL (SQLAlchemy 2.0).

Quy tắc cốt lõi:
- Chỉ trả sản phẩm `is_active = TRUE` có ít nhất 1 biến thể `is_active = TRUE`.
- Sử dụng `EXISTS` (`relationship.any(...)`) cho `product_origins`, `product_grind_options`,
  `product_variants` để lọc đa tiêu chí mà không gây nhân bản dòng sản phẩm.
- Sử dụng `selectinload()` để tránh truy vấn N+1 và tránh tích Đề-các khi nạp nhiều quan hệ 1-N.
- Giữ nguyên luật lọc danh mục N9 và thuật toán gợi ý sản phẩm liên quan theo `productService.ts`.
"""

from __future__ import annotations

from typing import cast

from sqlalchemy import Text, and_, cast as sa_cast, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Category,
    GrindOption,
    Product,
    ProductGrindOption,
    ProductOrigin,
    ProductVariant,
)
from app.schemas.product import (
    BeanTypeFilter,
    BrewMethodId,
    CategoryOut,
    CategorySlug,
    CoffeeFormat,
    GrindOptionId,
    GrindOptionOut,
    OriginCode,
    ProductListFilters,
    ProductListOut,
    ProductOut,
    ProductVariantOut,
    RoastLevel,
)

FORMAT_SEARCH_LABELS: dict[CoffeeFormat, str] = {
    "whole_bean": "nguyên hạt",
    "ground": "rang xay sẵn",
}


def _escape_like_pattern(raw_query: str) -> str:
    """Escape `%`, `_` và `\\` trước khi truyền vào ILIKE tham số hóa."""
    escaped = raw_query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


def _product_eager_options() -> tuple[object, ...]:
    """Nạp trước 4 quan hệ cần thiết bằng `selectinload()` để tránh N+1 và nhân dòng."""
    return (
        selectinload(Product.category),
        selectinload(Product.variants),
        selectinload(Product.grind_links).selectinload(ProductGrindOption.grind_option),
        selectinload(Product.origins),
    )


def _active_product_base_conditions() -> list[object]:
    """Điều kiện nền: sản phẩm đang mở bán và có ít nhất 1 biến thể đang hoạt động."""
    return [
        Product.is_active.is_(True),
        Product.variants.any(ProductVariant.is_active.is_(True)),
    ]


def _build_search_condition(raw_query: str):
    """Xây dựng điều kiện tìm kiếm đa trường tương thích `matchesSearchQuery` ở Frontend."""
    trimmed = raw_query.strip()
    pattern = _escape_like_pattern(trimmed)
    normalized_lower = trimmed.lower()

    # Hỗ trợ tìm từ khóa kiểu pha dạng "cold brew" / "cold-brew" / "pour over" / "pour-over"
    normalized_code_query = normalized_lower.replace(" ", "_").replace("-", "_")
    code_pattern = _escape_like_pattern(normalized_code_query)

    clauses = [
        Product.name.ilike(pattern, escape="\\"),
        Product.origin_label.ilike(pattern, escape="\\"),
        Product.bean_type_label.ilike(pattern, escape="\\"),
        Product.process_method.ilike(pattern, escape="\\"),
        Product.roast_label.ilike(pattern, escape="\\"),
        Product.short_description.ilike(pattern, escape="\\"),
        sa_cast(Product.flavor_notes, Text).ilike(pattern, escape="\\"),
        Product.grind_links.any(
            ProductGrindOption.grind_option.has(
                or_(
                    GrindOption.label.ilike(pattern, escape="\\"),
                    GrindOption.code.ilike(code_pattern, escape="\\"),
                )
            )
        ),
    ]

    # Khớp nhãn dạng cà phê tiếng Việt ("Nguyên hạt", "Rang xay sẵn")
    matched_formats = [
        fmt for fmt, label in FORMAT_SEARCH_LABELS.items() if normalized_lower in label
    ]
    if matched_formats:
        clauses.append(Product.format.in_(matched_formats))

    return or_(*clauses)


def _build_category_n9_condition(category_slug: CategorySlug):
    """Luật lọc danh mục N9 của Frontend (không lọc cứng theo 1 category_id duy nhất)."""
    if category_slug == "ca-phe-hat":
        return Product.format == "whole_bean"
    if category_slug == "rang-xay-pha-phin":
        return Product.grind_links.any(
            ProductGrindOption.grind_option.has(GrindOption.brew_method == "phin")
        )
    if category_slug == "rang-xay-pha-may":
        return Product.grind_links.any(
            ProductGrindOption.grind_option.has(GrindOption.brew_method == "espresso")
        )
    # rang-xay-pour-over: hỗ trợ cả giấy lọc (pour_over) lẫn ủ lạnh (cold_brew)
    return Product.grind_links.any(
        ProductGrindOption.grind_option.has(GrindOption.brew_method.in_(("pour_over", "cold_brew")))
    )


def _serialize_category(category: Category) -> CategoryOut:
    return CategoryOut(
        id=category.id,
        slug=cast(CategorySlug, category.slug),
        name=category.name,
        formatLabel=category.format_label,
        shortDescription=category.short_description,
        recommendedFor=category.recommended_for,
    )


def _serialize_product(product: Product) -> ProductOut:
    active_variants = sorted(
        (v for v in product.variants if v.is_active),
        key=lambda v: (v.weight_grams, v.id),
    )
    if not active_variants:
        raise ValueError(f"Sản phẩm id={product.id} không có biến thể hoạt động để hiển thị.")

    sorted_grinds = sorted(
        product.grind_links,
        key=lambda link: (link.sort_order, link.grind_option_id),
    )

    grind_options = [
        GrindOptionOut(
            id=cast(GrindOptionId, link.grind_option.code),
            label=link.grind_option.label,
            hint=link.grind_option.hint,
            isDefault=link.is_default,
        )
        for link in sorted_grinds
    ]

    recommended_brews = [
        cast(BrewMethodId, link.grind_option.brew_method)
        for link in sorted_grinds
        if link.grind_option.brew_method is not None
    ]

    origin_codes = sorted(cast(OriginCode, item.origin_code) for item in product.origins)
    lowest_price = min(v.price_vnd for v in active_variants)
    is_out_of_stock = all(v.stock_quantity <= 0 for v in active_variants)

    return ProductOut(
        id=product.id,
        slug=product.slug,
        name=product.name,
        categorySlug=cast(CategorySlug, product.category.slug),
        format=cast(CoffeeFormat, product.format),
        origin=product.origin_label,
        originCodes=origin_codes,
        beanCategory=cast(BeanTypeFilter, product.bean_category),
        beanType=product.bean_type_label,
        processMethod=product.process_method,
        roastLevel=cast(RoastLevel, product.roast_level),
        roastLabel=product.roast_label,
        acidityScore=product.acidity_score,  # type: ignore[arg-type]
        bitternessScore=product.bitterness_score,  # type: ignore[arg-type]
        bodyScore=product.body_score,  # type: ignore[arg-type]
        flavorNotes=list(product.flavor_notes),
        recommendedBrews=recommended_brews,
        shortDescription=product.short_description,
        imageUrl=product.image_url,
        imageAlt=product.image_alt,
        imageCaption=product.image_caption,
        imageWidth=product.image_width,
        imageHeight=product.image_height,
        isFeatured=product.is_featured,
        badgeText=product.badge_text,
        lowestPrice=lowest_price,
        isOutOfStock=is_out_of_stock,
        variants=[
            ProductVariantOut(
                id=v.id,
                sku=v.sku,
                weightGrams=v.weight_grams,  # type: ignore[arg-type]
                price=v.price_vnd,
                stockQuantity=v.stock_quantity,
            )
            for v in active_variants
        ],
        grindOptions=grind_options,
    )


def list_categories(db: Session) -> list[CategoryOut]:
    """Trả về toàn bộ danh mục cà phê sắp xếp ổn định theo `sort_order ASC, id ASC`."""
    stmt = select(Category).order_by(Category.sort_order.asc(), Category.id.asc())
    categories = db.scalars(stmt).all()
    return [_serialize_category(cat) for cat in categories]


def list_products(db: Session, filters: ProductListFilters) -> ProductListOut:
    """Truy vấn danh sách sản phẩm có lọc đa tiêu chí, tìm kiếm, sắp xếp giá & phân trang."""
    conditions = _active_product_base_conditions()

    if filters.q and filters.q.strip():
        conditions.append(_build_search_condition(filters.q))

    if filters.origin is not None:
        conditions.append(Product.origins.any(ProductOrigin.origin_code == filters.origin))

    if filters.bean is not None:
        conditions.append(Product.bean_category == filters.bean)

    if filters.format is not None:
        conditions.append(Product.format == filters.format)

    if filters.roast is not None:
        conditions.append(Product.roast_level == filters.roast)

    if filters.brew is not None:
        conditions.append(
            Product.grind_links.any(
                ProductGrindOption.grind_option.has(GrindOption.brew_method == filters.brew)
            )
        )

    if filters.stock == "in_stock":
        conditions.append(
            Product.variants.any(
                and_(ProductVariant.is_active.is_(True), ProductVariant.stock_quantity > 0)
            )
        )

    if filters.featured is not None:
        conditions.append(Product.is_featured.is_(filters.featured))

    if filters.category is not None:
        conditions.append(_build_category_n9_condition(filters.category))

    # Tổng số bản ghi khớp điều kiện TRƯỚC khi cắt phân trang (offset/limit)
    count_stmt = select(func.count(Product.id)).where(*conditions)
    total = int(db.scalar(count_stmt) or 0)

    if total == 0:
        return ProductListOut(items=[], total=0)

    # Biểu thức tính giá thấp nhất từ các biến thể active ngay trong PostgreSQL
    min_price_subquery = (
        select(func.min(ProductVariant.price_vnd))
        .where(
            ProductVariant.product_id == Product.id,
            ProductVariant.is_active.is_(True),
        )
        .correlate(Product)
        .scalar_subquery()
    )

    stmt = select(Product).options(*_product_eager_options()).where(*conditions)

    if filters.sort == "price_asc":
        stmt = stmt.order_by(min_price_subquery.asc(), Product.id.asc())
    elif filters.sort == "price_desc":
        stmt = stmt.order_by(min_price_subquery.desc(), Product.id.asc())
    else:
        stmt = stmt.order_by(Product.id.asc())

    if filters.offset > 0:
        stmt = stmt.offset(filters.offset)
    if filters.limit is not None:
        stmt = stmt.limit(filters.limit)

    products = db.scalars(stmt).all()
    return ProductListOut(
        items=[_serialize_product(product) for product in products],
        total=total,
    )


def get_product_by_slug(db: Session, slug: str) -> ProductOut | None:
    """Lấy chi tiết 1 sản phẩm đang hoạt động theo `slug`; trả `None` nếu không tìm thấy."""
    stmt = (
        select(Product)
        .options(*_product_eager_options())
        .where(Product.slug == slug, *_active_product_base_conditions())
    )
    product = db.scalar(stmt)
    if product is None:
        return None
    return _serialize_product(product)


def get_related_products(db: Session, slug: str, limit: int = 3) -> list[ProductOut] | None:
    """Gợi ý sản phẩm liên quan theo đúng thuật toán chấm điểm của `productService.ts`.

    Trả về `None` nếu `slug` gốc không tồn tại hoặc không còn hoạt động (để Router trả 404).
    """
    current_stmt = (
        select(Product)
        .options(*_product_eager_options())
        .where(Product.slug == slug, *_active_product_base_conditions())
    )
    current = db.scalar(current_stmt)
    if current is None:
        return None

    candidates_stmt = (
        select(Product)
        .options(*_product_eager_options())
        .where(Product.slug != slug, *_active_product_base_conditions())
        .order_by(Product.id.asc())
    )
    candidates = db.scalars(candidates_stmt).all()

    current_out = _serialize_product(current)
    current_brews = set(current_out.recommendedBrews)
    current_origins = set(current_out.originCodes)

    scored: list[tuple[int, int, ProductOut]] = []
    for candidate in candidates:
        cand_out = _serialize_product(candidate)
        score = 0
        shared_brews = len(current_brews.intersection(cand_out.recommendedBrews))
        score += shared_brews * 2
        if current_origins.intersection(cand_out.originCodes):
            score += 2
        if cand_out.roastLevel == current_out.roastLevel:
            score += 1
        if not cand_out.isOutOfStock:
            score += 1
        scored.append((-score, cand_out.id, cand_out))

    scored.sort(key=lambda item: (item[0], item[1]))
    return [entry[2] for entry in scored[:limit]]
