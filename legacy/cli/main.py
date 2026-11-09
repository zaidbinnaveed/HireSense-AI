import sys
import os
import time
# Ensure hiresense package is in path
sys.path.append(os.path.join(os.path.dirname(__file__)))

from hiresense.core.session_manager import SessionManager
from hiresense.core.user_manager import UserManager
from hiresense.models import Role, Difficulty
from hiresense.utils.pdf_generator import PDFGenerator

def print_slow(text):
    for char in text:
        sys.stdout.write(char)
        sys.stdout.flush()
        time.sleep(0.01)
    print()

def main():
    print("========================================")
    print("      Welcome to HireSense AI           ")
    print("========================================")
    
    # 0. User Login
    user_name = input("Enter your name: ")
    user_manager = UserManager()
    user = user_manager.get_or_create_user(user_name.lower().replace(" ", "_"), user_name)
    print(f"Welcome back, {user.name}!")
    if user.strengths:
        print(f"Your Strengths: {', '.join(user.strengths[:3])}")
    
    # 1. Setup
    print("\nSelect Role:")
    roles = list(Role)
    for i, r in enumerate(roles):
        print(f"{i+1}. {r.value}")
        
    choice_idx = int(input(f"Enter choice (1-{len(roles)}): ")) - 1
    if 0 <= choice_idx < len(roles):
        role = roles[choice_idx]
    else:
        print("Invalid choice, defaulting to Backend.")
        role = Role.BACKEND
    
    print("\nSelect Difficulty:")
    print("1. Junior")
    print("2. Mid")
    print("3. Senior")
    choice = input("Enter choice (1-3): ")
    if choice == "3":
        diff = Difficulty.SENIOR
    elif choice == "2":
        diff = Difficulty.MID
    else:
        diff = Difficulty.JUNIOR
        
    print(f"\nStarting {diff.value} {role.value} Interview...")
    print_slow("Initializing AI Interviewer...")
    
    manager = SessionManager()
    session = manager.create_session("user_01", role, diff)
    
    # 2. Loop
    while not session.is_completed:
        question = manager.get_current_question(session.id)
        if not question:
            break
            
        print("\n" + "-"*40)
        print_slow(f"AI: {question.text}")
        
        # Timer simulation
        start_time = time.time()
        answer_text = input("\nYou: ")
        duration = time.time() - start_time
        
        print_slow("\nAnalyzing answer...")
        feedback = manager.submit_answer(session.id, answer_text, duration)
        
        print(f"\n[Feedback]")
        print(f"Relevance: {feedback.relevance_score}/10 | Confidence: {feedback.confidence_score}/10")
        print(f"Comment: {feedback.text_feedback}")
        if feedback.improvement_tips:
            print(f"Tip: {feedback.improvement_tips[0]}")
            
    # 3. Summary
    print("\n" + "="*40)
    print("Interview Completed!")
    summary = manager.get_session_summary(session.id)
    print(f"Average Score: {summary.get('average_score', 0):.1f}/10")
    
    # Save stats
    summary["date"] = str(datetime.now().date())
    user_manager.update_user_stats(user.id, summary)
    
    # 4. Export
    export = input("\nExport report to PDF? (y/n): ")
    if export.lower() == 'y':
        gen = PDFGenerator()
        report_data = {
            "date": str(datetime.now().date()),
            "role": role.value,
            "score": f"{summary.get('average_score', 0):.1f}",
            "details": []
        }
        for i, ans in enumerate(session.answers):
            # Find corresponding feedback
            fb = session.feedbacks[i]
            # Find question text (simplified lookup)
            q_text = "Question " + str(i+1) # ideally we store this mapping better
            
            report_data["details"].append({
                "question": q_text,
                "answer": ans.user_text,
                "feedback": fb.text_feedback
            })
            
        gen.generate_report(report_data, "interview_report.pdf")

if __name__ == "__main__":
    from datetime import datetime
    main()
