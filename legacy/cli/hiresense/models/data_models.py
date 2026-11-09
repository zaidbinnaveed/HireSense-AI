from dataclasses import dataclass, field
from typing import List, Dict, Optional
from enum import Enum
from datetime import datetime
import uuid

class Role(Enum):
    FRONTEND = "Frontend Developer"
    BACKEND = "Backend Developer"
    FULL_STACK = "Full Stack Developer"
    SOFTWARE_ENG = "Software Engineer"
    AI_ENG = "AI Engineer"
    DATA_ENG = "Data Engineer"
    DATA_SCIENTIST = "Data Scientist"
    DATA_ANALYST = "Data Analyst"
    MARKETING = "Marketing"
    PRODUCT = "Product Manager"

class Difficulty(Enum):
    JUNIOR = "Junior"
    MID = "Mid"
    SENIOR = "Senior"

class QuestionType(Enum):
    TECHNICAL = "Technical"
    BEHAVIORAL = "Behavioral"
    SCENARIO = "Scenario"
    CODING_LOGIC = "Coding Logic"

@dataclass
class Question:
    id: str
    text: str
    role: Optional[Role]
    difficulty: Optional[Difficulty]
    q_type: QuestionType
    keywords: List[str] = field(default_factory=list)
    follow_up_triggers: Dict[str, str] = field(default_factory=dict)  # keyword -> follow_up_question_id

@dataclass
class Answer:
    question_id: str
    user_text: str
    timestamp: datetime = field(default_factory=datetime.now)
    duration_seconds: float = 0.0

@dataclass
class Feedback:
    question_id: str
    clarity_score: int  # 1-10
    depth_score: int    # 1-10
    relevance_score: int # 1-10
    confidence_score: int # 1-10
    text_feedback: str
    improvement_tips: List[str]

@dataclass
class InterviewSession:
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = ""
    role: Role = Role.BACKEND
    difficulty: Difficulty = Difficulty.JUNIOR
    mode: str = "mock"  # mock, timed, etc.
    start_time: datetime = field(default_factory=datetime.now)
    answers: List[Answer] = field(default_factory=list)
    feedbacks: List[Feedback] = field(default_factory=list)
    is_completed: bool = False

@dataclass
class UserProfile:
    id: str
    name: str
    interview_history: List[str] = field(default_factory=list) # List of session IDs
    strengths: List[str] = field(default_factory=list)
    weaknesses: List[str] = field(default_factory=list)
