from typing import Optional, Dict
from datetime import datetime
from hiresense.models import InterviewSession, Role, Difficulty, Answer, Feedback
from hiresense.core.question_manager import QuestionManager
from hiresense.core.evaluator import Evaluator

class SessionManager:
    def __init__(self):
        self.question_manager = QuestionManager()
        self.evaluator = Evaluator()
        self.active_sessions: Dict[str, InterviewSession] = {}
        # Keep track of current question index for each session
        self.session_state: Dict[str, dict] = {} 

    def create_session(self, user_id: str, role: Role, difficulty: Difficulty, mode: str = "mock") -> InterviewSession:
        session = InterviewSession(
            user_id=user_id,
            role=role,
            difficulty=difficulty,
            mode=mode
        )
        # Pre-load questions
        questions = self.question_manager.get_questions_for_session(role, difficulty)
        
        self.active_sessions[session.id] = session
        self.session_state[session.id] = {
            "questions": questions,
            "current_index": 0,
            "pending_followup": None
        }
        return session

    def get_current_question(self, session_id: str):
        state = self.session_state.get(session_id)
        if not state:
            return None
            
        # Check if there is a pending follow-up
        if state["pending_followup"]:
            return state["pending_followup"]
            
        questions = state["questions"]
        idx = state["current_index"]
        
        if idx < len(questions):
            return questions[idx]
        return None

    def submit_answer(self, session_id: str, text: str, duration: float = 0.0) -> Feedback:
        session = self.active_sessions.get(session_id)
        state = self.session_state.get(session_id)
        if not session or not state:
            raise ValueError("Invalid Session")
            
        current_q = self.get_current_question(session_id)
        
        # Check Time Limits (Pressure Mode)
        # Assuming timed mode implies ~2 mins per question for mock logic
        is_timed_out = False
        time_penalty = 0
        if session.mode == "timed":
             limit = 120 # 2 minutes
             if duration > limit:
                 is_timed_out = True
                 time_penalty = 2 # Deduction for timeout
        
        # Record answer
        answer = Answer(question_id=current_q.id, user_text=text, duration_seconds=duration)
        session.answers.append(answer)
        
        # Evaluate
        feedback = self.evaluator.evaluate_answer(current_q, answer)
        
        # Apply Time Penalties
        if is_timed_out:
            feedback.confidence_score = max(1, feedback.confidence_score - time_penalty)
            feedback.text_feedback += " (Note: You exceeded the time limit for this question.)"
            
        session.feedbacks.append(feedback)
        
        # Logic for Follow-up vs Next Question
        # If it was a follow-up, clear it and don't advance index yet (or do? usually follow-up is extra)
        # If it was a main question, check if we need a follow-up
        
        if state["pending_followup"]:
            # We just answered a follow-up. Move to next main question.
            state["pending_followup"] = None
            state["current_index"] += 1
        else:
            # Main question answered. Check if we should trigger follow-up
            # Only trigger if not the last question and randomly or based on logic
            follow_up_text = self.question_manager.generate_follow_up(text, current_q)
            if follow_up_text:
                # Create a temporary Question object for the follow-up
                from hiresense.models import Question, QuestionType
                follow_up_q = Question(
                    id=f"{current_q.id}_followup",
                    text=follow_up_text,
                    role=session.role,
                    difficulty=session.difficulty,
                    q_type=QuestionType.BEHAVIORAL # Usually follow-ups are probing
                )
                state["pending_followup"] = follow_up_q
            else:
                state["current_index"] += 1
                
        # Check completion
        if state["current_index"] >= len(state["questions"]) and not state["pending_followup"]:
            session.is_completed = True
            
        return feedback

    def get_session_summary(self, session_id: str) -> dict:
        session = self.active_sessions.get(session_id)
        if not session:
            return {}

        if not session.feedbacks:
            return {
                "total_questions": 0,
                "average_score": 0.0,
                "clarity_avg": 0.0,
                "depth_avg": 0.0,
                "relevance_avg": 0.0,
                "confidence_avg": 0.0,
                "strengths": [],
                "weaknesses": [],
            }

        n = len(session.feedbacks)
        clarity_avg = sum(f.clarity_score for f in session.feedbacks) / n
        depth_avg = sum(f.depth_score for f in session.feedbacks) / n
        relevance_avg = sum(f.relevance_score for f in session.feedbacks) / n
        confidence_avg = sum(f.confidence_score for f in session.feedbacks) / n
        overall_avg = (clarity_avg + depth_avg + relevance_avg + confidence_avg) / 4

        strengths = []
        weaknesses = []
        for f in session.feedbacks:
            if f.improvement_tips:
                # Simple heuristic: high relevance/clarity => treat as strength context, low => weakness.
                if f.relevance_score >= 8 or f.clarity_score >= 8:
                    strengths.extend(f.improvement_tips)
                elif f.relevance_score <= 5 or f.clarity_score <= 5:
                    weaknesses.extend(f.improvement_tips)

        return {
            "total_questions": n,
            "average_score": overall_avg,
            "clarity_avg": clarity_avg,
            "depth_avg": depth_avg,
            "relevance_avg": relevance_avg,
            "confidence_avg": confidence_avg,
            "strengths": strengths,
            "weaknesses": weaknesses,
        }
