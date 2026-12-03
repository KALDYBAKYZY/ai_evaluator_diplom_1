import pytest

from app.ai.agents import run_evaluation, weighted_score
from app.ai.citations import verify_quote
from app.ai.document import build_document
from app.ai.extractor import ExtractionError, extract_slides
from app.ai.providers import AgentResult, MockProvider
from app.ai.rubric import DEFAULT_CRITERIA
from pydantic import ValidationError
from tests.conftest import make_pptx_bytes

pytestmark = pytest.mark.unit


def test_weighted_score_uses_rubric_weights():
    results = [
        {"score": 5, "weight": 20},
        {"score": 4, "weight": 25},
        {"score": 3, "weight": 20},
        {"score": 2, "weight": 20},
        {"score": 1, "weight": 15},
    ]
    total, percent = weighted_score(results)
    assert total == 3.15
    assert percent == 63


def test_rubric_weights_sum_to_100():
    assert sum(c["weight"] for c in DEFAULT_CRITERIA) == 100
    assert len(DEFAULT_CRITERIA) == 5


def test_verify_quote_finds_text_and_fixes_slide():
    doc = build_document({"title": "X", "problem": "Нет данных"}, [{"slide": 2, "text": "Мы провели 30 интервью с клиентами."}])
    assert verify_quote(doc, "провели 30 интервью", 5) == (True, 2)
    assert verify_quote(doc, "мы провели 30   ИНТЕРВЬЮ", 2) == (True, 2)


def test_verify_quote_rejects_invented_text():
    doc = build_document({"title": "X", "problem": "Проблема студентов"}, [])
    verified, _ = verify_quote(doc, "Рынок 500 млн долларов", None)
    assert verified is False


def test_agent_result_rejects_score_out_of_range():
    with pytest.raises(ValidationError):
        AgentResult(score=7, justification="ok")
    with pytest.raises(ValidationError):
        AgentResult(score=0, justification="ok")


def test_mock_provider_gives_low_score_without_data():
    doc = build_document({"title": "Пусто", "problem": "Что-то"}, [])
    criterion = next(c for c in DEFAULT_CRITERIA if c["key"] == "finance")
    result = MockProvider().assess(criterion, doc)
    assert result.score == 1
    assert result.quote == ""


def test_full_evaluation_graph_with_mock():
    doc = build_document(
        {
            "title": "EduBot",
            "problem": "Мы провели 30 интервью со студентами.",
            "solution": "AI платформа с MVP и API.",
            "business_model": "Подписка B2B, канал продаж — прямые продажи.",
        },
        [{"slide": 1, "text": "Цена 5000 тенге. Затраты на сервер 100 $."}],
    )
    criteria = [{k: c[k] for k in ("key", "name", "description", "weight", "agent_name")} for c in DEFAULT_CRITERIA]
    result = run_evaluation(doc, criteria, MockProvider())
    assert len(result["results"]) == 5
    assert 1 <= result["total_score"] <= 5
    assert all(r["quote_verified"] for r in result["results"] if r["quote"])
    assert result["summary"]["summary"]


def test_extract_pptx(tmp_path):
    path = tmp_path / "deck.pptx"
    path.write_bytes(make_pptx_bytes(["Проблема. Студенты ждут", "Рынок. 120 млн $"]))
    slides = extract_slides(path)
    assert [s["slide"] for s in slides] == [1, 2]
    assert "120 млн $" in slides[1]["text"]


def test_extract_rejects_unknown_format(tmp_path):
    path = tmp_path / "notes.txt"
    path.write_text("hello")
    with pytest.raises(ExtractionError):
        extract_slides(path)
