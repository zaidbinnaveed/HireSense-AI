from hiresense.core.session_manager import SessionManager
from hiresense.core.user_manager import UserManager
from hiresense.models import Role, Difficulty

def test_flow():
    print("Testing flow...")
    
    # 1. User
    um = UserManager()
    user = um.get_or_create_user("test_user", "Test User")
    assert user.name == "Test User"
    
    # 2. Session
    sm = SessionManager()
    session = sm.create_session(user.id, Role.BACKEND, Difficulty.JUNIOR)
    assert session.role == Role.BACKEND
    
    # 3. Question
    q = sm.get_current_question(session.id)
    assert q is not None
    print(f"Question: {q.text}")
    
    # 4. Answer
    fb = sm.submit_answer(session.id, "I think lists are mutable and tuples are immutable.")
    print(f"Feedback: {fb.relevance_score} {fb.text_feedback}")
    assert fb.relevance_score > 0
    
    # 5. Summary
    summary = sm.get_session_summary(session.id)
    assert "average_score" in summary
    
    print("Test Passed!")

if __name__ == "__main__":
    test_flow()
