"""Dữ liệu Seed ban đầu đối chiếu 1:1 với `frontend/src/data/mockProducts.ts` và `productService.ts`.

Nguyên tắc:
- Không tự sáng tạo sản phẩm, giá bán, tồn kho, vùng trồng hay đơn hàng giả ngoài phạm vi đã phê duyệt.
- Bảo toàn chính xác ID (`1..4`, `1..5`, `101..108`, `1011..1082`), SKU, slug, giá VND,
  tồn kho mẫu (bao gồm `stock_quantity = 0` của Arabica Khe Sanh sơ chế mật) và liên kết đa vùng trồng
  (`son-la`, `dak-lak`) của hai dòng phối trộn (`103`, `108`).
- Tuyệt đối không chứa dữ liệu đơn hàng hay khách hàng (`orders = 0`, `order_items = 0`).
"""

from __future__ import annotations

from typing import Any

SEED_CATEGORIES: tuple[dict[str, Any], ...] = (
    {
        "id": 1,
        "slug": "ca-phe-hat",
        "name": "Cà phê hạt nguyên chất",
        "format_label": "Nguyên hạt",
        "short_description": (
            "Hạt rang mộc còn nguyên vẹn, giữ hương lâu cho người tự xay ngay trước khi pha."
        ),
        "recommended_for": "Tự xay theo mọi kiểu pha",
        "sort_order": 1,
    },
    {
        "id": 2,
        "slug": "rang-xay-pha-phin",
        "name": "Rang xay pha phin",
        "format_label": "Xay pha phin",
        "short_description": (
            "Cỡ xay vừa đều tay để nước nhỏ giọt chậm, chiết xuất đậm vị cho ly đen đá hoặc sữa đá."
        ),
        "recommended_for": "Phin nhôm, phin đồng",
        "sort_order": 2,
    },
    {
        "id": 3,
        "slug": "rang-xay-pha-may",
        "name": "Rang xay pha máy",
        "format_label": "Xay pha máy",
        "short_description": (
            "Cỡ xay mịn ổn định cho máy pha cà phê gia đình và bình Moka, chiết xuất cân bằng."
        ),
        "recommended_for": "Máy pha cà phê, bình Moka",
        "sort_order": 3,
    },
    {
        "id": 4,
        "slug": "rang-xay-pour-over",
        "name": "Rang xay pha giấy lọc & ủ lạnh",
        "format_label": "Xay lọc & ủ lạnh",
        "short_description": (
            "Cỡ xay thô vừa, mức rang sáng vừa đến vừa để giữ hương trái cây và vị ngọt tự nhiên."
        ),
        "recommended_for": "Phễu lọc giấy (V60, Kalita), bình ủ lạnh",
        "sort_order": 4,
    },
)

SEED_GRIND_OPTIONS: tuple[dict[str, Any], ...] = (
    {
        "id": 1,
        "code": "whole_bean",
        "label": "Nguyên hạt (mặc định)",
        "hint": (
            "Giữ nguyên hạt rang để bảo toàn hương thơm lâu nhất cho người có máy xay tại nhà."
        ),
        "brew_method": None,
        "is_whole_bean": True,
        "sort_order": 1,
    },
    {
        "id": 2,
        "code": "phin",
        "label": "Xay vừa — Pha phin",
        "hint": "Cỡ đường cát mịn, nước nhỏ giọt chậm và đậm vị cho phin nhôm, phin đồng.",
        "brew_method": "phin",
        "is_whole_bean": False,
        "sort_order": 2,
    },
    {
        "id": 3,
        "code": "espresso",
        "label": "Xay mịn — Pha máy / Moka",
        "hint": "Cỡ xay mịn ổn định, phù hợp máy pha cà phê gia đình và bình Moka.",
        "brew_method": "espresso",
        "is_whole_bean": False,
        "sort_order": 3,
    },
    {
        "id": 4,
        "code": "pour_over",
        "label": "Xay thô vừa — Pha giấy lọc",
        "hint": (
            "Cỡ đường cát vừa cho phễu lọc giấy (V60, Kalita), giữ hương trái cây thanh sáng."
        ),
        "brew_method": "pour_over",
        "is_whole_bean": False,
        "sort_order": 4,
    },
    {
        "id": 5,
        "code": "cold_brew",
        "label": "Xay thô — Ủ lạnh (Cold Brew)",
        "hint": "Cỡ muối biển thô giúp chiết xuất chậm êm dịu, hạn chế vị đắng gắt.",
        "brew_method": "cold_brew",
        "is_whole_bean": False,
        "sort_order": 5,
    },
)

SEED_PRODUCTS: tuple[dict[str, Any], ...] = (
    {
        "id": 101,
        "category_id": 2,
        "slug": "robusta-buon-ma-thuot-rang-moc",
        "name": "Robusta Buôn Ma Thuột",
        "format": "ground",
        "origin_label": "Buôn Ma Thuột, Đắk Lắk",
        "bean_category": "robusta",
        "bean_type_label": "100% Robusta",
        "process_method": "Sơ chế khô tự nhiên",
        "roast_level": "dark",
        "roast_label": "Rang vừa đậm",
        "acidity_score": 1,
        "bitterness_score": 4,
        "body_score": 5,
        "flavor_notes": ["Hương thơm nồng", "Đắng dịu", "Hậu ngọt thanh"],
        "short_description": (
            "Thể chất đậm đà, vị đắng dịu và hậu ngọt thanh — phù hợp cho tách cà phê phin sáng quen thuộc."
        ),
        "image_url": "/images/beans-robusta-bmt.webp",
        "image_alt": (
            "Ảnh chụp cận cảnh hạt cà phê Robusta rang vừa đậm minh họa cho Robusta Buôn Ma Thuột"
        ),
        "image_caption": "Ảnh minh họa hạt Robusta rang vừa đậm",
        "image_width": 800,
        "image_height": 1000,
        "is_featured": True,
        "is_active": True,
        "badge_text": None,
    },
    {
        "id": 102,
        "category_id": 1,
        "slug": "arabica-cau-dat-da-lat",
        "name": "Arabica Cầu Đất",
        "format": "whole_bean",
        "origin_label": "Cầu Đất, Đà Lạt",
        "bean_category": "arabica",
        "bean_type_label": "100% Arabica",
        "process_method": "Sơ chế ướt",
        "roast_level": "medium",
        "roast_label": "Rang vừa",
        "acidity_score": 4,
        "bitterness_score": 2,
        "body_score": 3,
        "flavor_notes": ["Chua thanh trái cây", "Hương hoa nhẹ", "Hậu ngọt dịu"],
        "short_description": (
            "Chua thanh nhẹ như trái cây chín, ít đắng và hậu ngọt dịu, phù hợp người thích vị thanh sáng."
        ),
        "image_url": "/images/beans-arabica-caudat.webp",
        "image_alt": "Ảnh chụp cận cảnh hạt cà phê Arabica rang vừa minh họa cho Arabica Cầu Đất",
        "image_caption": "Ảnh minh họa hạt Arabica rang vừa",
        "image_width": 800,
        "image_height": 1000,
        "is_featured": True,
        "is_active": True,
        "badge_text": None,
    },
    {
        "id": 103,
        "category_id": 3,
        "slug": "phoi-tron-ngay-xua-son-la-dak-lak",
        "name": "Phối Trộn Ngày Xưa (70/30)",
        "format": "ground",
        "origin_label": "Đắk Lắk & Sơn La",
        "bean_category": "blend",
        "bean_type_label": "Công thức dự kiến: 70% Robusta · 30% Arabica",
        "process_method": "Sơ chế khô và sơ chế ướt",
        "roast_level": "medium",
        "roast_label": "Rang vừa",
        "acidity_score": 2,
        "bitterness_score": 3,
        "body_score": 4,
        "flavor_notes": ["Đậm vừa", "Hương dịu nhẹ", "Hậu cân bằng"],
        "short_description": (
            "Công thức phối trộn dự kiến gồm 70% Robusta và 30% Arabica, cân bằng độ đậm và hương thơm cho pha máy lẫn phin sữa."
        ),
        "image_url": "/images/beans-blend-ngayxua.webp",
        "image_alt": (
            "Ảnh chụp cận cảnh hạt cà phê rang minh họa cho dòng Phối Trộn Ngày Xưa (70/30)"
        ),
        "image_caption": "Ảnh minh họa hạt cà phê rang",
        "image_width": 800,
        "image_height": 1000,
        "is_featured": True,
        "is_active": True,
        "badge_text": None,
    },
    {
        "id": 104,
        "category_id": 4,
        "slug": "arabica-khe-sanh-honey",
        "name": "Arabica Khe Sanh sơ chế mật",
        "format": "ground",
        "origin_label": "Khe Sanh, Quảng Trị",
        "bean_category": "arabica",
        "bean_type_label": "100% Arabica Catimor",
        "process_method": "Sơ chế mật ong",
        "roast_level": "light",
        "roast_label": "Rang sáng vừa",
        "acidity_score": 4,
        "bitterness_score": 1,
        "body_score": 3,
        "flavor_notes": ["Trái cây chín", "Chua thanh", "Hậu ngọt mật"],
        "short_description": (
            "Giữ lại một phần lớp nhầy tự nhiên khi phơi, mang đến vị chua thanh và hậu ngọt mật khi pha giấy lọc hoặc ủ lạnh."
        ),
        "image_url": "/images/beans-arabica-khesanh.webp",
        "image_alt": (
            "Ảnh chụp cận cảnh hạt cà phê Arabica rang minh họa cho Arabica Khe Sanh sơ chế mật"
        ),
        "image_caption": "Ảnh minh họa hạt Arabica rang",
        "image_width": 800,
        "image_height": 1000,
        "is_featured": True,
        "is_active": True,
        "badge_text": None,
    },
    {
        "id": 105,
        "category_id": 1,
        "slug": "arabica-son-la-rang-sang",
        "name": "Arabica Sơn La rang sáng",
        "format": "whole_bean",
        "origin_label": "Sơn La",
        "bean_category": "arabica",
        "bean_type_label": "100% Arabica",
        "process_method": "Chưa công bố (dữ liệu mẫu)",
        "roast_level": "light",
        "roast_label": "Rang sáng",
        "acidity_score": 5,
        "bitterness_score": 1,
        "body_score": 2,
        "flavor_notes": ["Chua thanh sáng", "Đắng nhẹ", "Thể chất gọn"],
        "short_description": (
            "Hồ sơ hương vị mẫu thiên về vị chua thanh, đắng nhẹ và thể chất gọn — phù hợp pha giấy lọc từ hạt Arabica nguyên hạt rang sáng."
        ),
        "image_url": "/images/beans-arabica-sonla-light.webp",
        "image_alt": (
            "Ảnh chụp cận cảnh hạt cà phê Arabica rang sáng–vừa minh họa cho Arabica Sơn La rang sáng"
        ),
        "image_caption": "Ảnh minh họa hạt Arabica rang sáng–vừa",
        "image_width": 800,
        "image_height": 1000,
        "is_featured": True,
        "is_active": True,
        "badge_text": None,
    },
    {
        "id": 106,
        "category_id": 1,
        "slug": "robusta-dak-lak-rang-dam",
        "name": "Robusta Đắk Lắk rang đậm",
        "format": "whole_bean",
        "origin_label": "Đắk Lắk",
        "bean_category": "robusta",
        "bean_type_label": "100% Robusta",
        "process_method": "Chưa công bố (dữ liệu mẫu)",
        "roast_level": "dark",
        "roast_label": "Rang đậm",
        "acidity_score": 1,
        "bitterness_score": 5,
        "body_score": 5,
        "flavor_notes": ["Đắng rõ", "Đậm mạnh", "Ít chua"],
        "short_description": (
            "Hồ sơ hương vị mẫu đậm mạnh, vị đắng rõ và ít chua nhờ mức rang đậm — phù hợp pha phin truyền thống từ hạt Robusta nguyên hạt."
        ),
        "image_url": "/images/beans-robusta-daklak-dark.webp",
        "image_alt": (
            "Ảnh chụp cận cảnh hạt cà phê nguyên hạt rang đậm minh họa cho Robusta Đắk Lắk rang đậm"
        ),
        "image_caption": "Ảnh minh họa hạt cà phê nguyên hạt rang đậm",
        "image_width": 800,
        "image_height": 1000,
        "is_featured": True,
        "is_active": True,
        "badge_text": None,
    },
    {
        "id": 107,
        "category_id": 1,
        "slug": "arabica-khe-sanh-rang-vua",
        "name": "Arabica Khe Sanh rang vừa",
        "format": "whole_bean",
        "origin_label": "Khe Sanh, Quảng Trị",
        "bean_category": "arabica",
        "bean_type_label": "100% Arabica",
        "process_method": "Chưa công bố (dữ liệu mẫu)",
        "roast_level": "medium",
        "roast_label": "Rang vừa",
        "acidity_score": 3,
        "bitterness_score": 2,
        "body_score": 3,
        "flavor_notes": ["Chua và đắng cân bằng", "Thể chất vừa", "Dễ uống"],
        "short_description": (
            "Hồ sơ hương vị mẫu cân bằng giữa vị chua và đắng ở mức rang vừa — linh hoạt cho cả pha máy lẫn pha giấy lọc từ hạt Arabica nguyên hạt."
        ),
        "image_url": "/images/beans-arabica-khesanh-medium.webp",
        "image_alt": (
            "Ảnh chụp cận cảnh hạt cà phê Arabica rang vừa minh họa cho Arabica Khe Sanh rang vừa"
        ),
        "image_caption": "Ảnh minh họa hạt Arabica rang vừa",
        "image_width": 800,
        "image_height": 1000,
        "is_featured": True,
        "is_active": True,
        "badge_text": None,
    },
    {
        "id": 108,
        "category_id": 1,
        "slug": "robusta-arabica-blend-50-50",
        "name": "Robusta & Arabica Blend (50/50)",
        "format": "whole_bean",
        "origin_label": "Đắk Lắk & Sơn La",
        "bean_category": "blend",
        "bean_type_label": "Công thức mẫu: 50% Robusta · 50% Arabica",
        "process_method": "Chưa công bố (dữ liệu mẫu)",
        "roast_level": "medium",
        "roast_label": "Rang vừa",
        "acidity_score": 2,
        "bitterness_score": 3,
        "body_score": 4,
        "flavor_notes": ["Đậm vừa cân bằng", "Đắng dịu", "Chua nhẹ hài hòa"],
        "short_description": (
            "Công thức phối trộn mẫu gồm 50% Robusta và 50% Arabica ở mức rang vừa, cân bằng giữa độ đậm, vị đắng và độ chua nhẹ cho pha máy lẫn pha phin."
        ),
        "image_url": "/images/beans-blend-5050.webp",
        "image_alt": (
            "Ảnh chụp cận cảnh hạt cà phê phối trộn rang minh họa cho Robusta & Arabica Blend (50/50)"
        ),
        "image_caption": "Ảnh minh họa hạt cà phê phối trộn rang",
        "image_width": 800,
        "image_height": 1000,
        "is_featured": True,
        "is_active": True,
        "badge_text": None,
    },
)

SEED_PRODUCT_VARIANTS: tuple[dict[str, Any], ...] = (
    # Robusta Buôn Ma Thuột (101)
    {"id": 1011, "product_id": 101, "sku": "TNX-BMT-250", "weight_grams": 250, "price_vnd": 145000, "stock_quantity": 18, "is_active": True},
    {"id": 1012, "product_id": 101, "sku": "TNX-BMT-500", "weight_grams": 500, "price_vnd": 275000, "stock_quantity": 10, "is_active": True},
    {"id": 1013, "product_id": 101, "sku": "TNX-BMT-1000", "weight_grams": 1000, "price_vnd": 520000, "stock_quantity": 4, "is_active": True},
    # Arabica Cầu Đất (102)
    {"id": 1021, "product_id": 102, "sku": "TNX-CD-250", "weight_grams": 250, "price_vnd": 185000, "stock_quantity": 14, "is_active": True},
    {"id": 1022, "product_id": 102, "sku": "TNX-CD-500", "weight_grams": 500, "price_vnd": 350000, "stock_quantity": 7, "is_active": True},
    # Phối Trộn Ngày Xưa (70/30) (103)
    {"id": 1031, "product_id": 103, "sku": "TNX-BLD-250", "weight_grams": 250, "price_vnd": 165000, "stock_quantity": 22, "is_active": True},
    {"id": 1032, "product_id": 103, "sku": "TNX-BLD-500", "weight_grams": 500, "price_vnd": 315000, "stock_quantity": 9, "is_active": True},
    {"id": 1033, "product_id": 103, "sku": "TNX-BLD-1000", "weight_grams": 1000, "price_vnd": 590000, "stock_quantity": 5, "is_active": True},
    # Arabica Khe Sanh sơ chế mật (104) — Minh họa trạng thái Out of Stock (stock_quantity = 0)
    {"id": 1041, "product_id": 104, "sku": "TNX-KS-250", "weight_grams": 250, "price_vnd": 195000, "stock_quantity": 0, "is_active": True},
    {"id": 1042, "product_id": 104, "sku": "TNX-KS-500", "weight_grams": 500, "price_vnd": 370000, "stock_quantity": 0, "is_active": True},
    # Arabica Sơn La rang sáng (105)
    {"id": 1051, "product_id": 105, "sku": "TNX-SL-250", "weight_grams": 250, "price_vnd": 175000, "stock_quantity": 20, "is_active": True},
    {"id": 1052, "product_id": 105, "sku": "TNX-SL-500", "weight_grams": 500, "price_vnd": 330000, "stock_quantity": 12, "is_active": True},
    # Robusta Đắk Lắk rang đậm (106)
    {"id": 1061, "product_id": 106, "sku": "TNX-DL-250", "weight_grams": 250, "price_vnd": 150000, "stock_quantity": 25, "is_active": True},
    {"id": 1062, "product_id": 106, "sku": "TNX-DL-500", "weight_grams": 500, "price_vnd": 280000, "stock_quantity": 15, "is_active": True},
    # Arabica Khe Sanh rang vừa (107)
    {"id": 1071, "product_id": 107, "sku": "TNX-KSM-250", "weight_grams": 250, "price_vnd": 190000, "stock_quantity": 16, "is_active": True},
    {"id": 1072, "product_id": 107, "sku": "TNX-KSM-500", "weight_grams": 500, "price_vnd": 360000, "stock_quantity": 8, "is_active": True},
    # Robusta & Arabica Blend (50/50) (108)
    {"id": 1081, "product_id": 108, "sku": "TNX-BLD50-250", "weight_grams": 250, "price_vnd": 170000, "stock_quantity": 18, "is_active": True},
    {"id": 1082, "product_id": 108, "sku": "TNX-BLD50-500", "weight_grams": 500, "price_vnd": 320000, "stock_quantity": 10, "is_active": True},
)

SEED_PRODUCT_GRIND_OPTIONS: tuple[dict[str, Any], ...] = (
    # 101: Robusta Buôn Ma Thuột -> phin (mặc định), espresso
    {"product_id": 101, "grind_option_id": 2, "is_default": True, "sort_order": 1},
    {"product_id": 101, "grind_option_id": 3, "is_default": False, "sort_order": 2},
    # 102: Arabica Cầu Đất -> whole_bean (mặc định), pour_over, cold_brew
    {"product_id": 102, "grind_option_id": 1, "is_default": True, "sort_order": 1},
    {"product_id": 102, "grind_option_id": 4, "is_default": False, "sort_order": 2},
    {"product_id": 102, "grind_option_id": 5, "is_default": False, "sort_order": 3},
    # 103: Phối Trộn Ngày Xưa (70/30) -> espresso (mặc định), phin
    {"product_id": 103, "grind_option_id": 3, "is_default": True, "sort_order": 1},
    {"product_id": 103, "grind_option_id": 2, "is_default": False, "sort_order": 2},
    # 104: Arabica Khe Sanh sơ chế mật -> pour_over (mặc định), cold_brew
    {"product_id": 104, "grind_option_id": 4, "is_default": True, "sort_order": 1},
    {"product_id": 104, "grind_option_id": 5, "is_default": False, "sort_order": 2},
    # 105: Arabica Sơn La rang sáng -> whole_bean (mặc định), pour_over
    {"product_id": 105, "grind_option_id": 1, "is_default": True, "sort_order": 1},
    {"product_id": 105, "grind_option_id": 4, "is_default": False, "sort_order": 2},
    # 106: Robusta Đắk Lắk rang đậm -> whole_bean (mặc định), phin
    {"product_id": 106, "grind_option_id": 1, "is_default": True, "sort_order": 1},
    {"product_id": 106, "grind_option_id": 2, "is_default": False, "sort_order": 2},
    # 107: Arabica Khe Sanh rang vừa -> whole_bean (mặc định), espresso, pour_over
    {"product_id": 107, "grind_option_id": 1, "is_default": True, "sort_order": 1},
    {"product_id": 107, "grind_option_id": 3, "is_default": False, "sort_order": 2},
    {"product_id": 107, "grind_option_id": 4, "is_default": False, "sort_order": 3},
    # 108: Robusta & Arabica Blend (50/50) -> whole_bean (mặc định), espresso, phin
    {"product_id": 108, "grind_option_id": 1, "is_default": True, "sort_order": 1},
    {"product_id": 108, "grind_option_id": 3, "is_default": False, "sort_order": 2},
    {"product_id": 108, "grind_option_id": 2, "is_default": False, "sort_order": 3},
)

SEED_PRODUCT_ORIGINS: tuple[dict[str, Any], ...] = (
    {"product_id": 101, "origin_code": "buon-ma-thuot"},
    {"product_id": 102, "origin_code": "cau-dat"},
    # Phối Trộn Ngày Xưa (70/30): Đắk Lắk & Sơn La (không suy diễn thành buon-ma-thuot)
    {"product_id": 103, "origin_code": "son-la"},
    {"product_id": 103, "origin_code": "dak-lak"},
    {"product_id": 104, "origin_code": "khe-sanh"},
    {"product_id": 105, "origin_code": "son-la"},
    {"product_id": 106, "origin_code": "dak-lak"},
    {"product_id": 107, "origin_code": "khe-sanh"},
    # Robusta & Arabica Blend (50/50): Đắk Lắk & Sơn La
    {"product_id": 108, "origin_code": "dak-lak"},
    {"product_id": 108, "origin_code": "son-la"},
)
