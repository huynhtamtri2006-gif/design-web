"""Router REST API cho Danh mục và Sản phẩm cà phê (`/api/v1/categories`, `/api/v1/products*`)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.product import (
    BeanTypeFilter,
    BrewMethodId,
    CatalogSortOption,
    CategoryOut,
    CategorySlug,
    CoffeeFormat,
    OriginCode,
    ProductListFilters,
    ProductListOut,
    ProductOut,
    RoastLevel,
    StockFilter,
)
from app.services import product_service

router = APIRouter(tags=["Products"])

SLUG_PATTERN = r"^[a-z0-9-]+$"


@router.get(
    "/categories",
    response_model=list[CategoryOut],
    summary="Lấy danh sách danh mục cà phê",
)
def get_categories(db: Session = Depends(get_db)) -> list[CategoryOut]:
    """Trả về 4 danh mục trưng bày cà phê theo thứ tự `sort_order`."""
    return product_service.list_categories(db)


@router.get(
    "/products",
    response_model=ProductListOut,
    summary="Lấy danh sách sản phẩm cà phê (tìm kiếm, lọc đa tiêu chí, sắp xếp, phân trang)",
)
def get_products(
    q: str | None = Query(default=None, max_length=120, description="Từ khóa tìm kiếm sản phẩm."),
    origin: OriginCode | None = Query(default=None, description="Lọc theo mã vùng trồng."),
    bean: BeanTypeFilter | None = Query(default=None, description="Lọc theo nhóm giống hạt."),
    format: CoffeeFormat | None = Query(default=None, description="Lọc theo dạng nguyên hạt / rang xay."),
    roast: RoastLevel | None = Query(default=None, description="Lọc theo mức độ rang."),
    brew: BrewMethodId | None = Query(default=None, description="Lọc theo phương pháp pha phù hợp."),
    stock: StockFilter = Query(default="all", description="Lọc tình trạng tồn kho (`all` hoặc `in_stock`)."),
    sort: CatalogSortOption = Query(default="default", description="Sắp xếp (`default`, `price_asc`, `price_desc`)."),
    featured: bool | None = Query(default=None, description="Lọc sản phẩm nổi bật trên Trang chủ."),
    category: CategorySlug | None = Query(default=None, description="Lọc theo danh mục hiển thị (luật N9)."),
    limit: int | None = Query(default=None, ge=1, le=50, description="Số sản phẩm tối đa trả về (tùy chọn)."),
    offset: int = Query(default=0, ge=0, description="Vị trí bắt đầu phân trang (mặc định 0)."),
    db: Session = Depends(get_db),
) -> ProductListOut:
    """Truy vấn danh sách cà phê đang hoạt động từ PostgreSQL."""
    filters = ProductListFilters(
        q=q,
        origin=origin,
        bean=bean,
        format=format,
        roast=roast,
        brew=brew,
        stock=stock,
        sort=sort,
        featured=featured,
        category=category,
        limit=limit,
        offset=offset,
    )
    return product_service.list_products(db, filters)


@router.get(
    "/products/{slug}",
    response_model=ProductOut,
    summary="Lấy chi tiết sản phẩm cà phê theo slug",
    responses={
        status.HTTP_404_NOT_FOUND: {
            "description": "Không tìm thấy sản phẩm theo slug hoặc sản phẩm đã ngừng bán.",
        }
    },
)
def get_product_detail(
    slug: str = Path(
        ...,
        min_length=1,
        max_length=120,
        pattern=SLUG_PATTERN,
        description="Đường dẫn slug duy nhất của dòng cà phê.",
    ),
    db: Session = Depends(get_db),
) -> ProductOut:
    """Trả về thông tin chi tiết 1 dòng cà phê kèm biến thể, độ xay và vùng trồng."""
    product = product_service.get_product_by_slug(db, slug)
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy dòng cà phê bạn yêu cầu.",
        )
    return product


@router.get(
    "/products/{slug}/related",
    response_model=list[ProductOut],
    summary="Lấy danh sách sản phẩm liên quan",
    responses={
        status.HTTP_404_NOT_FOUND: {
            "description": "Không tìm thấy sản phẩm gốc theo slug.",
        }
    },
)
def get_related_products(
    slug: str = Path(
        ...,
        min_length=1,
        max_length=120,
        pattern=SLUG_PATTERN,
        description="Slug của sản phẩm đang xem.",
    ),
    limit: int = Query(default=3, ge=1, le=6, description="Số sản phẩm liên quan tối đa (1–6)."),
    db: Session = Depends(get_db),
) -> list[ProductOut]:
    """Trả về danh sách gợi ý theo độ tương đồng kiểu pha, vùng trồng, mức rang và tồn kho."""
    related = product_service.get_related_products(db, slug, limit=limit)
    if related is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy dòng cà phê bạn yêu cầu.",
        )
    return related
