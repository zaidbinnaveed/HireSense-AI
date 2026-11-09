import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__)))

from hiresense.core.question_manager import QuestionManager
from hiresense.models import Role, Difficulty

def verify_all_roles():
    qm = QuestionManager()
    
    print("Verifying Question Bank for all Roles...")
    all_passed = True
    
    for role in Role:
        print(f"Checking {role.value}...", end=" ")
        # Try to get at least 1 question (difficulty doesn't matter for this check, use None logic or iterate)
        # Our get_questions_for_session filters by role
        
        # Check Junior
        qs = qm.get_questions_for_session(role, Difficulty.JUNIOR, count=1)
        if not qs:
            # Check Mid (maybe only mid exists)
             qs = qm.get_questions_for_session(role, Difficulty.MID, count=1)
             
        if not qs:
            # Check Senior
            qs = qm.get_questions_for_session(role, Difficulty.SENIOR, count=1)
            
        if qs:
            print(f"OK ({len(qs)} found)")
        else:
            print("FAIL (No questions found)")
            all_passed = False
            
    if all_passed:
        print("\nSUCCESS: All roles have at least one question.")
    else:
        print("\nFAILURE: Some roles are missing questions.")

if __name__ == "__main__":
    verify_all_roles()
