# ER-диаграмма

```mermaid
erDiagram
    USERS ||--o{ COURSES : "ведёт (mentor)"
    USERS ||--o{ STARTUPS : "отправляет (owner)"
    COURSES ||--o{ ASSIGNMENTS : "содержит"
    ASSIGNMENTS ||--o{ STARTUPS : "получает"
    STARTUPS ||--o{ EVALUATIONS : "оценивается"
    EVALUATIONS ||--|{ CRITERION_SCORES : "состоит из"
    CRITERIA ||--o{ CRITERION_SCORES : "по критерию"
    STARTUPS ||--o| MENTOR_REVIEWS : "итоговая оценка"
    USERS ||--o{ MENTOR_REVIEWS : "ставит (mentor)"

    USERS {
        int id PK
        varchar email UK "уникальный, индекс"
        varchar full_name
        varchar password_hash "bcrypt"
        varchar role "student | mentor | admin"
        bool is_active
        timestamptz created_at
    }
    COURSES {
        int id PK
        varchar title "индекс"
        text description
        int mentor_id FK
    }
    ASSIGNMENTS {
        int id PK
        int course_id FK "ON DELETE CASCADE"
        varchar title
        text description
        timestamptz deadline "может быть пустым"
    }
    STARTUPS {
        int id PK
        int assignment_id FK
        int owner_id FK
        varchar title "индекс"
        text problem
        text solution
        text market
        text business_model
        text team
        varchar stage "idea | prototype | mvp | growth"
        varchar status "submitted | evaluating | evaluated | reviewed | error"
        varchar file_name
        varchar file_path
        json slides "текст по слайдам"
    }
    CRITERIA {
        int id PK
        varchar key UK
        varchar name
        text description
        int weight "1..100"
        varchar agent_name
    }
    EVALUATIONS {
        int id PK
        int startup_id FK
        varchar mode "multi_agent | baseline"
        varchar status "pending | done | failed"
        varchar provider
        varchar model
        float total_score
        int percent
        text summary
        json strengths
        json weaknesses
        json recommendations
        int duration_ms
    }
    CRITERION_SCORES {
        int id PK
        int evaluation_id FK
        int criterion_id FK
        int score "CHECK 1..5"
        int mentor_score "CHECK 1..5, может быть пустым"
        text justification
        text quote
        int slide
        bool quote_verified
    }
    MENTOR_REVIEWS {
        int id PK
        int startup_id FK,UK "одна на стартап"
        int mentor_id FK
        float final_score "CHECK 1..5"
        text comment
    }
```

## Ограничения целостности

- `users.email` — уникальный.
- `criterion_scores (evaluation_id, criterion_id)` — уникальная пара: один балл на критерий.
- `mentor_reviews.startup_id` — уникальный: одна итоговая оценка на стартап.
- CHECK: `score`, `mentor_score`, `final_score` в диапазоне 1–5; `weight` от 1 до 100.
- Удаление курса удаляет задания, стартапы и оценки (`ON DELETE CASCADE`).
- Удалить преподавателя с курсами нельзя (`ON DELETE RESTRICT`), его можно заблокировать.
- Индексы: email, роль, title, статус, внешние ключи, `(assignment_id, status)`.

## Рубрика (5 критериев, веса)

| Критерий | Вес | Агент |
|---|---|---|
| Рынок и клиент | 20% | Агент рынка |
| Бизнес-модель | 25% | Агент бизнес-модели |
| Финансы | 20% | Агент финансов |
| Технология | 20% | Агент технологии |
| Инновационность | 15% | Агент инноваций |

Шкала: 1 — не раскрыто; 2 — упомянуто без обоснования; 3 — раскрыто частично; 4 — раскрыто, есть подтверждения; 5 — раскрыто полно и подтверждено данными.

Итоговый балл ИИ = Σ(балл × вес) / 100.
