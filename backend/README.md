# Backend — TIỆM NGÀY XƯA (Mini Full-stack MVP)

> **Ngăn xếp công nghệ dự kiến:** Python `3.12` + FastAPI + PostgreSQL `16` + SQLAlchemy `2.0` + Alembic + Pydantic `v2` + Pytest.  
> **Trạng thái hiện tại (Giai đoạn 4B.4):** Đã khởi tạo môi trường ảo Python độc lập `backend/.venv`, cấu trúc thư mục 3 lớp tối giản và cấu hình mẫu `.env.example`. Các thư viện (`fastapi`, `sqlalchemy`, `alembic`, `psycopg`) và mã nguồn ứng dụng sẽ được cài đặt và triển khai từ **Giai đoạn 4B.5** trở đi.

---

## 1. Sử dụng Môi trường Ảo Python (`backend/.venv`)

Môi trường ảo này được tạo riêng từ **Python 3.12.10 độc lập** (`py -3.12 -m venv backend/.venv`), **tách biệt hoàn toàn** với Miniconda `base` và các môi trường Machine Learning (như `omnih2o`).

### Cách dùng khuyến nghị: Gọi trực tiếp interpreter trong `.venv`

Không cần thay đổi PowerShell `ExecutionPolicy` và tránh nhầm sang Python của Miniconda:

```powershell
.\backend\.venv\Scripts\python.exe --version
.\backend\.venv\Scripts\python.exe -m pip --version
```

*(Tùy chọn: nếu PowerShell trên máy đã cho phép chạy script kích hoạt, bạn cũng có thể dùng `.\backend\.venv\Scripts\Activate.ps1` và thoát bằng `deactivate`.)*

---

## 2. Cấu hình Biến Môi trường (`.env`)

1. Tệp mẫu [`.env.example`](.env.example) được theo dõi trên Git và **chỉ chứa placeholder mật khẩu**.
2. Khi đến bước kết nối PostgreSQL (Giai đoạn 4B.5), sao chép tệp mẫu thành `backend/.env`:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
3. Mở `backend/.env` cục bộ và tự thay `CHANGE_ME_LOCAL_PASSWORD` bằng mật khẩu của role ứng dụng **`tnx_app`** (không dùng tài khoản quản trị `postgres`).
4. **Tuyệt đối không commit `backend/.env` lên Git** và không in/ghi log `DATABASE_URL` chứa mật khẩu.

---

## 3. Cấu trúc Thư mục (Kiến trúc 3 Lớp Tinh gọn)

```text
backend/
├── .venv/               # Môi trường ảo Python 3.12 cục bộ (đã loại trừ trong .gitignore)
├── .env.example         # Mẫu biến môi trường an toàn (chỉ placeholder)
├── README.md            # Hướng dẫn môi trường và cấu trúc Backend
├── app/
│   ├── core/            # Cấu hình .env (pydantic-settings) & tiện ích bảo mật (SHA-256 Guest Token, fingerprint)
│   ├── db/              # SQLAlchemy Base, Engine, SessionLocal và dependency get_db()
│   ├── models/          # Lớp 3 (ORM): 8 bảng PostgreSQL khớp docs/backend/database-design.md
│   ├── schemas/         # Hợp đồng Pydantic v2 cho dữ liệu vào/ra API
│   ├── services/        # Lớp 2 (Nghiệp vụ): lọc sản phẩm, Transaction khóa dòng trừ tồn kho, Idempotency
│   └── routers/         # Lớp 1 (HTTP): các endpoint REST dưới tiền tố /api/v1
└── tests/               # Bộ kiểm thử tự động pytest (chạy trên database kiểm thử riêng tiem_ngay_xua_test)
```

*(Thư mục `alembic/` và `scripts/` sẽ được khởi tạo cùng Alembic và script Seed trong các bước tiếp theo của Giai đoạn 4B.)*
