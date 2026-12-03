from __future__ import annotations

import uuid
from pathlib import Path

from fastapi import UploadFile

from app.core.config import settings
from app.core.exceptions import ValidationAppError

ALLOWED = {".pdf": b"%PDF", ".pptx": b"PK\x03\x04"}


def upload_root() -> Path:
    root = Path(settings.upload_dir)
    root.mkdir(parents=True, exist_ok=True)
    return root


async def save_upload(file: UploadFile) -> tuple[str, Path]:
    original = Path(file.filename or "").name
    suffix = Path(original).suffix.lower()
    if suffix not in ALLOWED:
        raise ValidationAppError("Можно загрузить только PDF или PPTX")
    max_bytes = settings.max_upload_mb * 1024 * 1024
    content = await file.read(max_bytes + 1)
    if len(content) > max_bytes:
        raise ValidationAppError(f"Файл больше {settings.max_upload_mb} МБ")
    if not content.startswith(ALLOWED[suffix]):
        raise ValidationAppError("Содержимое файла не похоже на PDF или PPTX")
    path = upload_root() / f"{uuid.uuid4().hex}{suffix}"
    path.write_bytes(content)
    return original, path


def delete_file(path: str | None) -> None:
    if not path:
        return
    target = Path(path)
    if target.exists() and target.is_file():
        target.unlink()
