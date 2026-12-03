import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.ai.providers import MockProvider
from app.ai.rubric import DEFAULT_CRITERIA
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models import (
    Assignment,
    Course,
    Criterion,
    Evaluation,
    EvaluationStatus,
    Startup,
    StartupStage,
    StartupStatus,
    User,
    UserRole,
)
from app.services.evaluation_service import process_evaluation

logger = logging.getLogger("seed")

USERS = [
    ("admin@demo.kz", "Администратор Системы", "Admin12345", UserRole.admin),
    ("mentor@demo.kz", "Асель Нурланова", "Mentor12345", UserRole.mentor),
    ("student@demo.kz", "Данияр Ахметов", "Student12345", UserRole.student),
    ("student2@demo.kz", "Алия Серикова", "Student12345", UserRole.student),
]

STARTUPS = [
    {
        "owner": "student@demo.kz",
        "title": "EduMentor AI",
        "stage": StartupStage.mvp,
        "problem": "Студенты вузов Казахстана ждут обратную связь по проектам 1–2 недели. Мы провели 32 интервью со студентами и 6 с преподавателями.",
        "solution": "AI-платформа, которая проверяет учебные проекты и даёт рекомендации за 5 минут. Есть рабочий MVP: веб-приложение и API.",
        "market": "Целевой сегмент — частные вузы Казахстана. Рынок EdTech в стране оценивается в 120 млн $. Конкуренты: Coursera, локальные LMS без AI.",
        "business_model": "Подписка B2B для вузов: 300 000 тенге в месяц за факультет. Канал продаж — прямые продажи и пилоты.",
        "team": "3 разработчика, 1 дизайнер, 1 менеджер проекта.",
    },
    {
        "owner": "student@demo.kz",
        "title": "AgroSense",
        "stage": StartupStage.prototype,
        "problem": "Фермеры теряют до 20% урожая из-за позднего обнаружения болезней растений.",
        "solution": "Датчики и мобильное приложение с алгоритмом распознавания болезней по фото. Есть прототип.",
        "market": "Фермерские хозяйства Алматинской области.",
        "business_model": "Продажа датчиков и платная подписка на аналитику.",
        "team": "2 инженера.",
    },
    {
        "owner": "student2@demo.kz",
        "title": "QazTravel Guide",
        "stage": StartupStage.idea,
        "problem": "Туристам сложно найти местных гидов в регионах Казахстана.",
        "solution": "Маркетплейс, который соединяет туристов и местных гидов.",
        "market": "",
        "business_model": "Комиссия 10% с каждого заказа.",
        "team": "1 основатель.",
    },
]


def seed() -> None:
    db = SessionLocal()
    try:
        if db.scalar(select(User).where(User.email == "admin@demo.kz")):
            logger.info("Seed data already exists, skipping")
            return

        for c in DEFAULT_CRITERIA:
            if not db.scalar(select(Criterion).where(Criterion.key == c["key"])):
                db.add(
                    Criterion(
                        key=c["key"],
                        name=c["name"],
                        description=c["description"],
                        weight=c["weight"],
                        agent_name=c["agent_name"],
                    )
                )

        users = {}
        for email, name, password, role in USERS:
            user = User(email=email, full_name=name, password_hash=hash_password(password), role=role)
            db.add(user)
            users[email] = user
        db.flush()

        course = Course(
            title="Технологическое предпринимательство",
            description="Курс о создании и проверке технологических стартапов.",
            mentor_id=users["mentor@demo.kz"].id,
        )
        db.add(course)
        db.flush()
        pitch = Assignment(
            course_id=course.id,
            title="Питч-дек стартапа",
            description="Загрузите презентацию стартапа (PDF или PPTX) и заполните анкету.",
            deadline=datetime.now(timezone.utc) + timedelta(days=14),
        )
        canvas = Assignment(
            course_id=course.id,
            title="Lean Canvas",
            description="Опишите бизнес-модель стартапа по шаблону Lean Canvas.",
        )
        db.add_all([pitch, canvas])
        second = Course(
            title="Цифровые продукты и AI",
            description="Проектирование цифровых продуктов с использованием AI.",
            mentor_id=users["mentor@demo.kz"].id,
        )
        db.add(second)
        db.flush()

        created = []
        for data in STARTUPS:
            owner = users[data["owner"]]
            fields = {k: v for k, v in data.items() if k != "owner"}
            startup = Startup(**fields, assignment_id=pitch.id, owner_id=owner.id, status=StartupStatus.submitted)
            db.add(startup)
            created.append(startup)
        db.commit()

        provider = MockProvider()
        evaluation = Evaluation(
            startup_id=created[0].id,
            status=EvaluationStatus.pending,
            provider=provider.name,
            model=provider.model,
        )
        created[0].status = StartupStatus.evaluating
        db.add(evaluation)
        db.commit()
        evaluation_id = evaluation.id
    finally:
        db.close()

    process_evaluation(evaluation_id, MockProvider())
    logger.info("Seed data created")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    seed()
