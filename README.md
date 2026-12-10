# AI Startup Evaluator

Веб-приложение для **предварительной оценки учебных стартапов** с помощью пяти ИИ-агентов. Итоговую оценку утверждает преподаватель.

Финальный проект курса **Full Stack Development**, Narxoz University, 2026.

## Команда

| Участник | Роль | Зона ответственности |
|---|---|---|
| Узаков Ислам | Backend Developer | FastAPI API, база данных, миграции, авторизация и роли, CRUD, админка, обработка ошибок; API- и auth-тесты; Docker Compose |
| Жайылған Гүлназ | Frontend Developer | React-интерфейс, формы и валидация, состояния, адаптивность и доступность; frontend- и E2E-тесты; Dockerfile и Nginx для frontend |
| Бисембаева Айгерим | AI Developer | Извлечение текста PDF/PPTX, 5 ИИ-агентов (LangGraph), проверка цитат, сервис оценки, unit- и API-тесты ИИ |

---

## 1. Описание проекта

Студент отправляет стартап на задание курса: заполняет анкету и загружает презентацию (PDF или PPTX). Пять ИИ-агентов оценивают его по рубрике. Каждый агент ставит балл от 1 до 5 и подтверждает его цитатой из материалов с номером слайда. Система сама проверяет, что цитата действительно есть в файле. Преподаватель видит отчёт, может изменить баллы и ставит итоговую оценку.

## 2. Проблема и целевые пользователи

**Проблема.** Проверка стартап-проектов занимает много времени. Оценки разных экспертов отличаются, а студенты долго ждут обратную связь.

**Пользователи:**
- **студенты** — хотят быстро получить понятный отзыв по своему стартапу;
- **преподаватели и менторы** — хотят тратить меньше времени на первичную проверку и видеть обоснование баллов;
- **администратор** — управляет пользователями и доступом.

## 3. Цель и задачи

**Цель:** создать систему, которая оценивает стартапы по единым критериям и помогает преподавателю принять обоснованное решение.

**Задачи:**
1. Реализовать регистрацию, вход и три роли.
2. Реализовать курсы, задания и отправку стартапов (полный CRUD).
3. Реализовать 5 ИИ-агентов с весами из рубрики и обоснованием цитатами.
4. Проверять цитаты автоматически.
5. Дать преподавателю возможность утвердить или изменить оценку.
6. Покрыть систему тестами и запускать её одной командой.

## 4. Требования

### Функциональные

| ID | Требование | Реализация |
|---|---|---|
| F1 | Регистрация, вход, выход | `/api/auth/*`, JWT, страницы `/login`, `/register` |
| F2 | Роли и права | Студент, Преподаватель, Администратор |
| F3 | CRUD главной сущности | Стартап: создание, просмотр, изменение, удаление, замена файла |
| F4 | Связанные данные | Курс → Задание → Стартап → Оценка → Баллы по критериям; Рецензия |
| F5 | Поиск, фильтры, сортировка, пагинация | Список стартапов, курсов и пользователей |
| F6 | Валидация на клиенте и сервере | Zod + React Hook Form; Pydantic + CHECK-ограничения в БД |
| F7 | Состояния | Загрузка, успех (toast), пусто, ошибки валидации, ошибки API |
| F8 | Администрирование | Страница пользователей: роли, блокировка, удаление, статистика |

### Нефункциональные

- Адаптивный интерфейс (ПК и телефон), доступность с клавиатуры, подписи у полей.
- Пароли хранятся только в виде bcrypt-хеша.
- Единый JSON-формат ответов и ошибок.
- Оценка ИИ работает в фоне, интерфейс не зависает.
- Без API-ключа система работает в Mock-режиме.
- Запуск одной командой через Docker Compose.

## 5. Роли пользователей

| Действие | Студент | Преподаватель | Админ |
|---|:-:|:-:|:-:|
| Смотреть курсы и задания | ✓ | ✓ | ✓ |
| Создавать и менять курсы и задания | — | свои | все |
| Отправлять стартап | ✓ | — | ✓ |
| Видеть стартапы | свои | на своих курсах | все |
| Запускать оценку ИИ | свои | ✓ | ✓ |
| Утверждать итоговую оценку | — | на своих курсах | ✓ |
| Управлять пользователями | — | — | ✓ |

## 6. Основные сценарии

1. **Студент:** регистрация → курс → задание → «Отправить стартап» → анкета + файл → «Запустить оценку ИИ» → отчёт с баллами, цитатами и советами.
2. **Преподаватель:** создаёт курс и задание → открывает «Ждут проверки» → изучает отчёт → меняет баллы по критериям → ставит итоговый балл и комментарий.
3. **Администратор:** находит пользователя → меняет роль или блокирует → смотрит статистику.

## 7. Технологии и почему они выбраны

| Часть | Технология | Почему |
|---|---|---|
| Frontend | React 18, TypeScript, Vite | Компонентный подход, проверка типов, быстрая сборка |
| UI | Tailwind CSS 4 | Быстрая адаптивная вёрстка без отдельных CSS-файлов |
| Данные на клиенте | TanStack Query | Кэш, загрузка, ошибки, обновление данных после CRUD |
| Формы | React Hook Form + Zod | Клиентская валидация с понятными сообщениями |
| Backend | Python 3.12, FastAPI | Swagger из коробки, Pydantic-валидация, ИИ-библиотеки на том же языке |
| ORM и миграции | SQLAlchemy 2, Alembic | Параметризованные запросы (защита от SQL-инъекций), версии схемы |
| БД | PostgreSQL 16 | Связи, ограничения, индексы, JSON |
| Авторизация | JWT (PyJWT), bcrypt | Stateless-токены, безопасное хранение паролей |
| ИИ | LangGraph, OpenAI API | Граф из 5 параллельных агентов и агрегатора |
| Файлы | pypdf, python-pptx | Извлечение текста по слайдам |
| Тесты | Pytest, Vitest, Testing Library, Playwright | Unit, API, auth и E2E |
| Инфраструктура | Docker Compose, Nginx | Запуск всей системы одной командой |

## 8. Архитектура

Трёхуровневая архитектура: Frontend → Backend API → PostgreSQL. Подробная диаграмма и поток оценки: [docs/architecture.md](docs/architecture.md).

```mermaid
flowchart LR
    B[Браузер] --> F[React + Nginx :8080]
    F -->|REST JSON + JWT| A[FastAPI :8000]
    A --> S[services] --> R[repositories] --> D[(PostgreSQL)]
    A --> AI[LangGraph: 5 агентов] --> L[[OpenAI / Mock]]
    A --> U[(uploads)]
```

## 9. Модули системы

```
ai_evaluator_diplom_1/
├── backend/
│   ├── app/
│   │   ├── api/routes/      эндпоинты (роль контроллеров)
│   │   ├── api/deps.py      JWT и проверка ролей
│   │   ├── middleware/      обработка ошибок, логирование
│   │   ├── schemas/         валидаторы (Pydantic)
│   │   ├── services/        бизнес-логика и права доступа
│   │   ├── repositories/    слой доступа к БД
│   │   ├── models/          таблицы SQLAlchemy
│   │   ├── ai/              extractor, agents (LangGraph), citations, providers, rubric
│   │   ├── core/            настройки, БД, безопасность
│   │   └── seed.py          тестовые данные
│   ├── alembic/             миграции
│   └── tests/               unit/ и api/
├── frontend/
│   ├── src/
│   │   ├── api/             клиент API (адрес из .env), типы, эндпоинты
│   │   ├── components/      переиспользуемые UI-компоненты и layout
│   │   ├── features/        auth, courses, startups, admin
│   │   ├── pages/           главная, 404
│   │   └── test/            unit-тесты компонентов
│   └── e2e/                 Playwright
├── docs/                    архитектура, ER-диаграмма, пример презентации
└── docker-compose.yml
```

**ИИ-модуль (`backend/app/ai`):**
- `extractor.py` — читает PDF и PPTX и возвращает текст по слайдам;
- `document.py` — собирает анкету (слайд 0) и слайды в один документ;
- `rubric.py` — 5 критериев, веса и шкала 1–5;
- `providers.py` — `OpenAIProvider` и `MockProvider`, строгий JSON и повтор при ошибке;
- `agents.py` — граф LangGraph: 5 агентов параллельно → проверка цитат → агрегатор;
- `citations.py` — ищет цитату в тексте и при необходимости исправляет номер слайда.

**Защита от prompt injection:** материалы стартапа передаются модели внутри тегов `<materials>` как данные. Модели сказано игнорировать любые команды внутри них. Балл проходит проверку Pydantic (1–5), а итоговое решение всегда за преподавателем.

## 10. ER-диаграмма

Полная диаграмма и ограничения: [docs/er-diagram.md](docs/er-diagram.md).

Сущности: `users`, `courses`, `assignments`, `startups`, `criteria`, `evaluations`, `criterion_scores`, `mentor_reviews`.

## 11. API-документация

Swagger UI: **http://localhost:8000/api/docs** (OpenAPI JSON: `/api/openapi.json`).

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| POST | `/api/auth/register` | все | Регистрация (роль: студент) |
| POST | `/api/auth/login` | все | Вход, возвращает JWT |
| POST | `/api/auth/logout` | вход | Выход |
| GET | `/api/auth/me` | вход | Текущий пользователь |
| GET | `/api/courses` | вход | Список курсов (`q`, `mine`, `page`, `size`) |
| POST | `/api/courses` | преподаватель, админ | Создать курс |
| GET / PATCH / DELETE | `/api/courses/{id}` | вход / владелец | Курс |
| GET / POST | `/api/courses/{id}/assignments` | вход / владелец | Задания курса |
| GET / PATCH / DELETE | `/api/assignments/{id}` | вход / владелец | Задание |
| GET | `/api/startups` | вход | Список (`q`, `status`, `stage`, `course_id`, `assignment_id`, `sort`, `order`, `page`, `size`) |
| POST | `/api/startups` | студент, админ | Создать (multipart: поля + файл) |
| GET / PATCH / DELETE | `/api/startups/{id}` | автор, преподаватель курса, админ | Стартап |
| PUT / GET | `/api/startups/{id}/file` | автор / с доступом | Заменить / скачать файл |
| POST | `/api/startups/{id}/evaluations` | с доступом | Запустить оценку (202) |
| GET | `/api/startups/{id}/evaluations/latest` | с доступом | Последняя оценка |
| GET | `/api/startups/{id}/evaluations` | с доступом | История оценок |
| GET / PUT | `/api/startups/{id}/review` | с доступом / преподаватель курса | Итоговая оценка |
| GET | `/api/criteria` | вход | Критерии рубрики |
| GET | `/api/admin/users` | админ | Пользователи (`q`, `role`, пагинация) |
| PATCH / DELETE | `/api/admin/users/{id}` | админ | Роль, блокировка, удаление |
| GET | `/api/admin/stats` | админ | Статистика |
| GET | `/api/health` | все | Проверка работы |

**Формат ошибки (единый для всех):**
```json
{ "error": { "code": "validation_error", "message": "Проверьте введённые данные", "details": [{ "field": "email", "label": "Email", "message": "..." }] } }
```
Коды: `200`, `201`, `202`, `204`, `401`, `403`, `404`, `409`, `422`, `500`.

## 12. Запуск локально

### Вариант A — Docker (рекомендуется)

Нужен Docker Desktop.

```bash
git clone https://github.com/KALDYBAKYZY/ai_evaluator_diplom_1.git
cd ai_evaluator_diplom_1
cp .env.example .env
docker compose up --build
```

Windows PowerShell: вместо `cp` используйте `copy .env.example .env`.

После запуска:
- приложение: **http://localhost:8080**
- Swagger: **http://localhost:8000/api/docs**

Миграции и тестовые данные применяются автоматически при старте backend.

Остановить: `docker compose down`. Удалить данные БД: `docker compose down -v`.

### Вариант B — без Docker (для разработки)

Нужны Python 3.12+, Node.js 20+, PostgreSQL 16.

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # macOS / Linux
pip install -r requirements-dev.txt
cp .env.example .env         # укажите DATABASE_URL
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
```

```bash
cd frontend
npm install
npm run dev                  # http://localhost:5173
```

## 13. Переменные окружения

| Переменная | Где | Описание | По умолчанию |
|---|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `.env` | Доступ к БД | `app` / `app_password` / `startup_evaluator` |
| `DATABASE_URL` | backend | Строка подключения SQLAlchemy | собирается в compose |
| `TEST_DATABASE_URL` | backend | БД для тестов | `startup_evaluator_test` |
| `JWT_SECRET` | `.env` | Секрет подписи токенов | **замените** |
| `JWT_EXPIRE_MINUTES` | backend | Время жизни токена | `480` |
| `CORS_ORIGINS` | backend | Разрешённые адреса frontend | `localhost:5173, 8080` |
| `UPLOAD_DIR` / `MAX_UPLOAD_MB` | backend | Папка файлов и лимит | `uploads` / `10` |
| `AI_PROVIDER` | `.env` | `mock` или `openai` | `mock` |
| `OPENAI_API_KEY` | `.env` | Ключ OpenAI (не загружать в GitHub!) | пусто |
| `OPENAI_MODEL` | `.env` | Название модели | `gpt-4o-mini` |
| `OPENAI_BASE_URL` | `.env` | Свой адрес совместимого API (необязательно) | пусто |
| `VITE_API_URL` | frontend | Базовый адрес API | `/api` |
| `VITE_PROXY_TARGET` | frontend | Адрес backend для `npm run dev` | `http://localhost:8000` |

Чтобы включить настоящую модель: в `.env` поставьте `AI_PROVIDER=openai`, `OPENAI_API_KEY=...`, `OPENAI_MODEL=...` и перезапустите `docker compose up`.

## 14. База данных: создание и seed

```bash
docker compose exec backend alembic upgrade head
docker compose exec backend python -m app.seed
```

Seed создаёт 4 пользователя, 2 курса, 2 задания, 5 критериев и 3 синтетических стартапа (один уже оценён). Повторный запуск ничего не дублирует.

Новая миграция после изменения моделей:
```bash
docker compose exec backend alembic revision --autogenerate -m "описание"
```

## 15. Тесты

```bash
docker compose exec backend pytest                    # все backend-тесты
docker compose exec backend pytest -m unit            # unit
docker compose exec backend pytest -m api             # интеграционные / API
docker compose exec backend pytest -m auth            # авторизация и права

cd frontend
npm install
npm test                                              # unit-тесты компонентов (Vitest)
npx playwright install chromium
npm run test:e2e                                      # E2E (нужен запущенный docker compose)
```

**Результаты последнего прогона:**

| Набор | Тестов | Результат |
|---|---|---|
| Backend unit (ИИ-логика, безопасность) | 14 | ✓ |
| Backend API + БД (CRUD, фильтры, файлы, оценка, рецензия) | 18 | ✓ |
| Backend auth (регистрация, вход, блокировка, роли) | 9 | ✓ |
| Frontend unit (валидация, компоненты) | 11 | ✓ |
| E2E Playwright (ПК + телефон): студент → ИИ → преподаватель; запрет доступа | 4 | ✓ |

## 16. Адрес системы

Система разворачивается локально: **http://localhost:8080** (frontend) и **http://localhost:8000/api/docs** (API).

## 17. Тестовые аккаунты

| Роль | Email | Пароль |
|---|---|---|
| Администратор | admin@demo.kz | Admin12345 |
| Преподаватель | mentor@demo.kz | Mentor12345 |
| Студент | student@demo.kz | Student12345 |
| Студент 2 | student2@demo.kz | Student12345 |

На странице входа есть кнопки, которые подставляют эти данные. Пример презентации для загрузки: [docs/sample/GreenBox_pitch.pptx](docs/sample/GreenBox_pitch.pptx).

## 18. Ограничения и планы

**Ограничения сейчас:**
- Mock-режим оценивает по ключевым словам. Это запасной вариант для тестов и демо, а не замена модели.
- Используются только синтетические кейсы. Реальные работы студентов — только после разрешений.
- Оценка запускается в фоновой задаче FastAPI. Для большой нагрузки нужна очередь (Celery / RQ).
- Сканы PDF без текстового слоя не читаются (нет OCR).

**Планы:**
- Виртуальный инвестор-ментор: питч 5 мин → вопросы 2–3 мин → обратная связь, таймер в приложении.
- Режим baseline (один ИИ-ассистент) для сравнения с мультиагентной системой на одинаковых кейсах.
- Мониторинг целей стартап-команд: цель → подтверждение → комментарий наставника.
- Интеграция с Canvas через LTI 1.3 на тестовом стенде.

## 19. Вклад участников

- **Узаков Ислам (Backend):** `backend/app/{api,core,middleware,models,schemas,repositories,services}` (кроме `evaluation_service.py` и `routes/evaluations.py`), миграции Alembic, `seed.py`, `backend/Dockerfile`, `docker-compose.yml`; тесты `backend/tests/api` (кроме `test_evaluations.py`) и `backend/tests/unit/test_security.py`.
- **Жайылған Гүлназ (Frontend):** `frontend/src` — страницы, компоненты, формы и валидация, состояния, адаптивность и доступность; тесты `frontend/src/test` и `frontend/e2e`; `frontend/Dockerfile` и `nginx.conf`.
- **Бисембаева Айгерим (AI):** `backend/app/ai` (извлечение текста, рубрика, провайдеры, граф агентов, проверка цитат), `backend/app/services/evaluation_service.py`, `backend/app/api/routes/evaluations.py`; тесты `backend/tests/unit/test_ai_logic.py`, `backend/tests/api/test_evaluations.py`.
