from typing import List
from hiresense.models import Question, Answer, Feedback, QuestionType

class Evaluator:
    def evaluate_answer(self, question: Question, answer: Answer) -> Feedback:
        """
        Evaluates an answer without external AI.
        Uses heuristics based on length, keywords, and linguistic patterns.
        """
        text = answer.user_text.lower()
        words = text.split()
        word_count = len(words)
        
        # 1. Depth Score (based on length and type)
        # Behavioral questions need longer answers
        min_words = 30 if question.q_type == QuestionType.BEHAVIORAL else 10
        opt_words = 100 if question.q_type == QuestionType.BEHAVIORAL else 50
        
        if word_count < min_words:
            depth = 3
        elif word_count < opt_words:
            depth = 7
        else:
            depth = 10
            
        # 2. Relevance Score (based on keyword matching)
        relevance = 5
        if question.keywords:
            # Check for synonyms or partial matches (simple substring check)
            hits = 0
            missed = []
            for kw in question.keywords:
                kw_lower = kw.lower()
                if kw_lower in text:
                    hits += 1
                else:
                    missed.append(kw)
            
            # Weighted: Technical terms are critical
            ratio = hits / len(question.keywords)
            relevance = int(5 + (ratio * 5))
            relevance = min(10, relevance)
        else:
            relevance = 7 # Default if no keywords to check
            
        # 3. Confidence Score (detect hesitation)
        hesitation_words = ["maybe", "i think", "sort of", "probably", "not sure", "i guess"]
        confidence_words = ["definitely", "certainly", "experience", "implemented", "successfully", "result"]
        
        conf_score = 8
        for w in hesitation_words:
            if w in text:
                conf_score -= 1
        for w in confidence_words:
            if w in text:
                conf_score += 1
        conf_score = max(1, min(10, conf_score))
        
        # 4. Clarity (simple heuristic: avg sentence length or word complexity)
        # Keeping it simple: assumed clear unless very long sentences without punctuation
        clarity = 8
        if len(text) > 200 and "." not in text:
            clarity = 4 # Run-on sentence
            
        # Feedback Generation
        feedback_text = f"Good attempt. "
        tips = []
        
        if depth < 6:
            feedback_text += "Your answer was a bit brief. "
            if question.q_type == QuestionType.BEHAVIORAL:
                 tips.append("For behavioral questions, use the STAR method (Situation, Task, Action, Result).")
            else:
                 tips.append("Try to expand with more technical details or examples.")
            
        if relevance < 7:
            feedback_text += "You might have missed some key concepts. "
            if question.keywords:
                # Show top 3 missing keywords as hints
                missing_hints = missed[:3]
                if missing_hints:
                    tips.append(f"Consider mentioning: {', '.join(missing_hints)}")
                
        if conf_score < 6:
            feedback_text += "You sounded a bit uncertain. "
            tips.append("Avoid hesitation words like 'maybe' or 'I think'. State your answer with authority.")
            
        return Feedback(
            question_id=question.id,
            clarity_score=clarity,
            depth_score=depth,
            relevance_score=relevance,
            confidence_score=conf_score,
            text_feedback=feedback_text,
            improvement_tips=tips
        )
