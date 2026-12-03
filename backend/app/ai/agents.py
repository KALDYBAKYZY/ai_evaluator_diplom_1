import operator
from typing import Annotated, TypedDict

from langgraph.graph import END, START, StateGraph

from app.ai.citations import verify_quote
from app.ai.document import StartupDocument
from app.ai.providers import LLMProvider
from app.ai.rubric import CRITERIA_BY_KEY


class EvaluationState(TypedDict):
    document: StartupDocument
    results: Annotated[list[dict], operator.add]
    total_score: float
    percent: int
    summary: dict


def weighted_score(results: list[dict]) -> tuple[float, int]:
    total_weight = sum(r["weight"] for r in results) or 1
    score = sum(r["score"] * r["weight"] for r in results) / total_weight
    return round(score, 2), round(score / 5 * 100)


def make_agent_node(criterion: dict, provider: LLMProvider):
    def node(state: EvaluationState) -> dict:
        result = provider.assess(criterion, state["document"])
        return {
            "results": [
                {
                    "key": criterion["key"],
                    "name": criterion["name"],
                    "weight": criterion["weight"],
                    "score": result.score,
                    "justification": result.justification,
                    "quote": result.quote,
                    "slide": result.slide,
                }
            ]
        }

    return node


def verify_node(state: EvaluationState) -> dict:
    for result in state["results"]:
        verified, slide = verify_quote(state["document"], result["quote"], result["slide"])
        result["quote_verified"] = verified
        result["slide"] = slide
    total, percent = weighted_score(state["results"])
    return {"total_score": total, "percent": percent}


def build_graph(criteria: list[dict], provider: LLMProvider):
    graph = StateGraph(EvaluationState)
    agent_names = []
    for criterion in criteria:
        node_name = f"agent_{criterion['key']}"
        graph.add_node(node_name, make_agent_node(criterion, provider))
        graph.add_edge(START, node_name)
        agent_names.append(node_name)
    graph.add_node("verify", verify_node)

    def aggregate_node(state: EvaluationState) -> dict:
        ordered = sorted(state["results"], key=lambda r: [c["key"] for c in criteria].index(r["key"]))
        return {"summary": provider.summarize(state["document"], ordered).model_dump()}

    graph.add_node("aggregate", aggregate_node)
    graph.add_edge(agent_names, "verify")
    graph.add_edge("verify", "aggregate")
    graph.add_edge("aggregate", END)
    return graph.compile()


def enrich_criteria(criteria: list[dict]) -> list[dict]:
    enriched = []
    for c in criteria:
        base = CRITERIA_BY_KEY.get(c["key"], {})
        enriched.append({**base, **c, "keywords": base.get("keywords", [])})
    return enriched


def run_evaluation(document: StartupDocument, criteria: list[dict], provider: LLMProvider) -> dict:
    graph = build_graph(enrich_criteria(criteria), provider)
    state = graph.invoke({"document": document, "results": []})
    return {
        "results": state["results"],
        "total_score": state["total_score"],
        "percent": state["percent"],
        "summary": state["summary"],
    }
