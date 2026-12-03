from dataclasses import dataclass, field

FORM_SLIDE = 0

FORM_FIELDS = [
    ("title", "Название"),
    ("problem", "Проблема"),
    ("solution", "Решение"),
    ("market", "Рынок и клиенты"),
    ("business_model", "Бизнес-модель"),
    ("team", "Команда"),
    ("stage", "Стадия"),
]


@dataclass
class StartupDocument:
    title: str
    sections: list[dict] = field(default_factory=list)

    def as_prompt_text(self, max_chars: int) -> str:
        chunks = []
        for section in self.sections:
            label = "Анкета" if section["slide"] == FORM_SLIDE else f"Слайд {section['slide']}"
            chunks.append(f"[{label}]\n{section['text']}")
        text = "\n\n".join(chunks)
        return text[:max_chars]

    @property
    def full_text(self) -> str:
        return "\n".join(s["text"] for s in self.sections)


def build_document(startup_fields: dict, slides: list[dict] | None) -> StartupDocument:
    form_lines = []
    for key, label in FORM_FIELDS:
        value = startup_fields.get(key)
        if value:
            form_lines.append(f"{label}: {value}")
    sections = [{"slide": FORM_SLIDE, "text": "\n".join(form_lines)}]
    for slide in slides or []:
        if slide.get("text"):
            sections.append({"slide": int(slide["slide"]), "text": slide["text"]})
    return StartupDocument(title=startup_fields.get("title", ""), sections=sections)
