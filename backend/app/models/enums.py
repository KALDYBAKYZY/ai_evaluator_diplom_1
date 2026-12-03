import enum


class UserRole(str, enum.Enum):
    student = "student"
    mentor = "mentor"
    admin = "admin"


class StartupStage(str, enum.Enum):
    idea = "idea"
    prototype = "prototype"
    mvp = "mvp"
    growth = "growth"


class StartupStatus(str, enum.Enum):
    submitted = "submitted"
    evaluating = "evaluating"
    evaluated = "evaluated"
    reviewed = "reviewed"
    error = "error"


class EvaluationStatus(str, enum.Enum):
    pending = "pending"
    done = "done"
    failed = "failed"


class EvaluationMode(str, enum.Enum):
    multi_agent = "multi_agent"
    baseline = "baseline"
