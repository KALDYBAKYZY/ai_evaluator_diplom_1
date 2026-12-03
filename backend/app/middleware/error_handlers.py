import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.exceptions import AppError

logger = logging.getLogger("app.errors")

FIELD_NAMES = {
    "email": "Email",
    "password": "Пароль",
    "full_name": "Имя",
    "title": "Название",
    "problem": "Проблема",
    "solution": "Решение",
    "final_score": "Итоговый балл",
}


def error_body(code: str, message: str, details: object | None = None) -> dict:
    return {"error": {"code": code, "message": message, "details": details}}


def format_validation_errors(errors: list[dict]) -> list[dict]:
    result = []
    for err in errors:
        loc = [str(p) for p in err.get("loc", []) if p not in ("body", "query", "path", "form")]
        field = loc[-1] if loc else ""
        message = err.get("msg", "Неверное значение")
        if message.startswith("Value error, "):
            message = message.removeprefix("Value error, ")
        result.append({"field": field, "label": FIELD_NAMES.get(field, field), "message": message})
    return result


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def app_error_handler(request: Request, exc: AppError):
        return JSONResponse(status_code=exc.status_code, content=error_body(exc.code, exc.message, exc.details))

    @app.exception_handler(RequestValidationError)
    async def request_validation_handler(request: Request, exc: RequestValidationError):
        return JSONResponse(
            status_code=422,
            content=error_body("validation_error", "Проверьте введённые данные", format_validation_errors(exc.errors())),
        )

    @app.exception_handler(ValidationError)
    async def pydantic_validation_handler(request: Request, exc: ValidationError):
        return JSONResponse(
            status_code=422,
            content=error_body("validation_error", "Проверьте введённые данные", format_validation_errors(exc.errors())),
        )

    @app.exception_handler(StarletteHTTPException)
    async def http_error_handler(request: Request, exc: StarletteHTTPException):
        messages = {404: "Ресурс не найден", 405: "Метод не поддерживается"}
        return JSONResponse(
            status_code=exc.status_code,
            content=error_body("http_error", messages.get(exc.status_code, str(exc.detail))),
        )

    @app.exception_handler(Exception)
    async def unhandled_error_handler(request: Request, exc: Exception):
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=500,
            content=error_body("internal_error", "Внутренняя ошибка сервера. Попробуйте позже"),
        )
