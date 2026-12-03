import re

from app.ai.document import StartupDocument


def normalize(text: str) -> str:
    text = text.lower().replace("ё", "е")
    text = re.sub(r"[«»\"'“”„`]", "", text)
    return " ".join(re.sub(r"[^\w\s%$₸.,-]", " ", text).split())


def verify_quote(document: StartupDocument, quote: str, slide: int | None) -> tuple[bool, int | None]:
    target = normalize(quote)
    if len(target) < 8:
        return False, slide
    if slide is not None:
        for section in document.sections:
            if section["slide"] == slide and target in normalize(section["text"]):
                return True, slide
    for section in document.sections:
        if target in normalize(section["text"]):
            return True, section["slide"]
    return False, slide
