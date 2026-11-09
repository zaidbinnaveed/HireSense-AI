import json
import os
import random
from typing import List, Optional
from hiresense.models import Question, Role, Difficulty, QuestionType

class QuestionManager:
    def __init__(self, data_file: str = "hiresense/data/questions.json"):
        self.data_file = data_file
        self.questions = self._load_questions()

    def _load_questions(self) -> List[Question]:
        qs = []
        if not os.path.exists(self.data_file):
            # Fallback if file missing (should not happen in prod)
            return []
            
        try:
            with open(self.data_file, "r") as f:
                data = json.load(f)
                
            for item in data:
                # Map string values back to Enums
                role = None
                if item["role"]:
                    try:
                        role = Role(item["role"])
                    except ValueError:
                        # Fallback for matching by partial string or just skip strict check
                         # For now assume exact match or None
                        pass
                        
                difficulty = None
                try:
                    difficulty = Difficulty(item["difficulty"])
                except ValueError:
                    difficulty = Difficulty.MID
                    
                q_type = QuestionType.TECHNICAL
                try:
                    q_type = QuestionType(item["q_type"])
                except ValueError:
                    pass

                qs.append(Question(
                    id=item["id"],
                    text=item["text"],
                    role=role,
                    difficulty=difficulty,
                    q_type=q_type,
                    keywords=item.get("keywords", [])
                ))
        except Exception as e:
            print(f"Error loading questions: {e}")
            return []
            
        return qs

    def get_questions_for_session(self, role: Role, difficulty: Difficulty, count: int = 5) -> List[Question]:
        # Filter by role (specific role OR None for general) and difficulty
        candidates = [
            q for q in self.questions 
            if (q.role == role or q.role is None) and 
               (q.difficulty == difficulty or q.difficulty == Difficulty.MID) # Allow mid for mixed
        ]
        
        # If not enough, relax constraints
        if len(candidates) < count:
            candidates = [q for q in self.questions if q.role == role or q.role is None]
            
        return random.sample(candidates, min(len(candidates), count))

    def generate_follow_up(self, answer_text: str, previous_question: Question) -> Optional[str]:
        """
        Generates a follow-up question based on the answer.
        This is a rule-based simulation of 'Intelligence'.
        """
        text = answer_text.lower()
        
        # Heuristic 1: Vague answer
        if len(text.split()) < 5:
            return "Could you elaborate a bit more on that? Can you give a specific example?"
            
        # Heuristic 2: specific keywords triggers
        if "api" in text and "rest" not in text:
            return "You mentioned APIs. Do you prefer REST or GraphQL, and why?"
            
        if "database" in text or "db" in text:
            return "What factors would you consider when choosing between SQL and NoSQL for this?"
            
        # Heuristic 3: "How" or "Why" probes
        if previous_question.q_type == QuestionType.TECHNICAL:
            return f"That's a valid approach. What are the potential trade-offs of doing it that way?"
            
        return None
