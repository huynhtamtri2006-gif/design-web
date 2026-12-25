"""Các Pydantic v2 response schema dùng chung cho API TIỆM NGÀY XƯA."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    """Phản hồi kiểm tra sức khỏe Backend và kết nối PostgreSQL (`GET /api/v1/health`)."""

    model_config = ConfigDict(extra="forbid")

    status: Literal["ok", "error"]
    database: Literal["connected", "unavailable"]
