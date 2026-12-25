# Backend — TIỆM NGÀY XƯA (Mini Full-stack MVP)

> **Ngăn xếp công nghệ:** Python `3.12.10` + FastAPI + PostgreSQL `16` + SQLAlchemy `2.0` + Psycopg `3` + Alembic + Pydantic `v2` + Pytest.  
> **Trạng thái hiện tại (Giai đoạn 4B.5):** Đã khởi tạo môi trường ảo `backend/.venv`, cài đặt các thư viện cốt lõi trong `backend/requirements.txt`, và thiết lập lớp cấu hình + kết nối PostgreSQL an toàn (`app/core/config.py`, `app/db/base.py`, `app/db/session.py`).

---

## 1. Sử dụng Môi trường Ảo Python (`backend/.venv`)

Môi trường ảo được tạo riêng từ **Python 3.12.10 độc lập** (`py -3.12 -m venv backend/.venv`), **tách biệt hoàn toàn** với Miniconda `base` và môi trường Machine Learning (`omnih2o`).

### Cách dùng khuyến nghị: Gọi trực tiếp interpreter trong `.venv`

Không cần thay đổi PowerShell `ExecutionPolicy` và tránh nhầm sang Python của Miniconda:

```powershell
.\backend\.venv\Scripts\python.exe --version
.\backend\.venv\Scripts\python.exe -m pip check
```

### Tái tạo môi trường từ `requirements.txt`

```powershell
py -3.12 -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

---

## 2. Cấu hình Biến Môi trường An toàn (`backend/.env`)

1. Tệp mẫu [`.env.example`](.env.example) chỉ chứa placeholder mật khẩu và được theo dõi trên Git.
2. Sao chép tệp mẫu thành `backend/.env` trên máy cá nhân (tệp này đã bị `.gitignore` loại trừ):
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
3. Tự thay `CHANGE_ME_LOCAL_PASSWORD` trong `backend/.env` bằng mật khẩu cục bộ của role ứng dụng **`tnx_app`** (tuyệt đối **không** dùng tài khoản quản trị `postgres`).
4. **Nếu mật khẩu chứa ký tự đặc biệt (`@`, `#`, `:`, `/`, `%`, `?`, `&`):**
   * *Cách A:* URL-encode các ký tự đặc biệt trong `DATABASE_URL` và `TEST_DATABASE_URL` (VD: `@` → `%40`, `#` → `%23`, `:` → `%3A`, `/` → `%2F`, `%` → `%25`).
   * *Cách B (dễ hơn, không lo mã hóa sai):* Xóa/comment 2 dòng `DATABASE_URL` & `TEST_DATABASE_URL`, rồi bỏ `#` và điền khối `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `TEST_DB_NAME` để `app/core/config.py` tự lắp ghép an toàn bằng `sqlalchemy.engine.URL.create`.
5. **Quy tắc bảo mật:** Không bao giờ commit `backend/.env`, không chia sẻ mật khẩu trong chat và không in `DATABASE_URL` ra terminal/log.

---

## 3. Cấu trúc Thư mục (Kiến trúc 3 Lớp Tinh gọn)

```text
backend/
├── .venv/               # Môi trường ảo Python 3.12.10 cục bộ (đã loại trừ trong .gitignore)
├── .env.example         # Mẫu biến môi trường an toàn (chỉ placeholder)
├── requirements.txt     # Danh sách thư viện cốt lõi đã ghim phiên bản (GĐ 4B.5)
├── README.md            # Hướng dẫn môi trường và cấu trúc Backend
├── app/
│   ├── core/
│   │   └── config.py    # Đọc .env qua pydantic-settings (SecretStr, chặn postgres, không fallback test DB)
│   ├── db/
│   │   ├── base.py      # SQLAlchemy 2.0 DeclarativeBase + NAMING_CONVENTION cho Alembic
│   │   └── session.py   # SQLAlchemy Engine (psycopg 3), sessionmaker, get_db() & kiểm tra kết nối chỉ đọc
│   ├── models/          # Lớp 3 (ORM): 8 bảng PostgreSQL (triển khai ở GĐ 4B.6)
│   ├── schemas/         # Hợp đồng Pydantic v2 cho dữ liệu vào/ra API (GĐ 4C–4D)
│   ├── services/        # Lớp 2 (Nghiệp vụ): lọc sản phẩm, Transaction trừ kho, Idempotency (GĐ 4C–4D)
│   └── routers/         # Lớp 1 (HTTP): endpoint REST dưới tiền tố /api/v1 (GĐ 4B.7–4D)
└── tests/               # Bộ kiểm thử tự động pytest (chạy riêng trên tiem_ngay_xua_test)
```
