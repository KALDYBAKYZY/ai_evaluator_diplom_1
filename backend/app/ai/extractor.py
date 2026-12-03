from pathlib import Path

from pptx import Presentation
from pypdf import PdfReader


class ExtractionError(Exception):
    pass


def _clean(text: str) -> str:
    lines = [" ".join(line.split()) for line in text.splitlines()]
    return "\n".join(line for line in lines if line)


def extract_pdf(path: Path) -> list[dict]:
    try:
        reader = PdfReader(str(path))
        return [
            {"slide": i, "text": _clean(page.extract_text() or "")}
            for i, page in enumerate(reader.pages, start=1)
        ]
    except Exception as exc:
        raise ExtractionError("Не удалось прочитать PDF-файл") from exc


def extract_pptx(path: Path) -> list[dict]:
    try:
        presentation = Presentation(str(path))
    except Exception as exc:
        raise ExtractionError("Не удалось прочитать PPTX-файл") from exc
    slides = []
    for i, slide in enumerate(presentation.slides, start=1):
        parts = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                parts.append(shape.text_frame.text)
            if getattr(shape, "has_table", False) and shape.has_table:
                for row in shape.table.rows:
                    parts.append(" | ".join(cell.text for cell in row.cells))
        slides.append({"slide": i, "text": _clean("\n".join(parts))})
    return slides


def extract_slides(path: Path) -> list[dict]:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        return extract_pdf(path)
    if suffix == ".pptx":
        return extract_pptx(path)
    raise ExtractionError("Поддерживаются только PDF и PPTX")
