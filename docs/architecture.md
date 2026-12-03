# Архитектура системы

Трёхуровневая (layered) архитектура: Frontend → Backend API → База данных. ИИ-модуль — часть backend.

```mermaid
flowchart LR
    U[Пользователь<br/>браузер: ПК / телефон]

    subgraph FE[Presentation — Frontend :8080]
        R[React + TypeScript<br/>страницы, формы, роутинг]
        Q[TanStack Query<br/>загрузка и кэш данных]
        N[Nginx<br/>статика + прокси /api]
    end

    subgraph BE[Application — Backend FastAPI :8000]
        RT[routes<br/>HTTP-эндпоинты]
        MW[middleware<br/>JWT, ошибки, логи]
        SV[services<br/>бизнес-логика, права]
        RP[repositories<br/>доступ к БД]
        subgraph AI[AI-модуль]
            EX[extractor<br/>PDF / PPTX → текст]
            G[LangGraph<br/>5 агентов параллельно]
            CV[citations<br/>проверка цитат]
            AG[aggregator<br/>итоговый балл и советы]
        end
    end

    subgraph DL[Data Layer]
        DB[(PostgreSQL)]
        FS[(Папка uploads<br/>файлы презентаций)]
    end

    LLM[[OpenAI API<br/>или Mock-режим]]

    U --> N --> R
    R --> Q -->|HTTP JSON + JWT| RT
    RT --> MW --> SV --> RP --> DB
    SV --> EX --> FS
    SV --> G --> LLM
    G --> CV --> AG
```

## Слои и ответственность

| Слой | Ответственность | Где в коде |
|---|---|---|
| Presentation | Интерфейс, формы, навигация, состояния загрузки и ошибок | `frontend/src` |
| Routes (controllers) | Приём HTTP-запросов, коды ответов | `backend/app/api/routes` |
| Middleware | Проверка JWT, роли, единый формат ошибок, логирование | `backend/app/api/deps.py`, `backend/app/middleware` |
| Validators | Проверка входных данных | `backend/app/schemas` (Pydantic) |
| Services | Бизнес-логика и права доступа | `backend/app/services` |
| Repositories | Запросы к БД через ORM | `backend/app/repositories` |
| Models | Таблицы и связи | `backend/app/models` |
| AI | Извлечение текста, агенты, проверка цитат | `backend/app/ai` |
| Migrations | Схема БД | `backend/alembic` |
| Infrastructure | Запуск одной командой | `docker-compose.yml`, Dockerfile |

## Поток оценки стартапа

```mermaid
sequenceDiagram
    participant S as Студент
    participant F as Frontend
    participant A as API
    participant G as LangGraph
    participant D as PostgreSQL

    S->>F: Нажимает «Запустить оценку ИИ»
    F->>A: POST /api/startups/{id}/evaluations
    A->>D: Evaluation(status=pending), Startup(status=evaluating)
    A-->>F: 202 Accepted
    A->>G: фоновая задача
    par 5 агентов параллельно
        G->>G: Агент рынка
        G->>G: Агент бизнес-модели
        G->>G: Агент финансов
        G->>G: Агент технологии
        G->>G: Агент инноваций
    end
    G->>G: Проверка цитат + взвешенный балл
    G->>G: Агрегатор: выводы и советы
    G->>D: CriterionScore × 5, Evaluation(status=done)
    loop каждые 2 секунды
        F->>A: GET /api/startups/{id}
    end
    F-->>S: Отчёт с баллами и цитатами
```
