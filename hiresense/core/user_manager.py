import json
import os
from datetime import datetime
from typing import Optional
from hiresense.models import UserProfile

class UserManager:
    def __init__(self, data_dir: str = "hiresense/data"):
        self.data_dir = data_dir
        self.users_file = os.path.join(data_dir, "users.json")
        self._ensure_data_dir()
        self.users = self._load_users()

    def _ensure_data_dir(self):
        os.makedirs(self.data_dir, exist_ok=True)
        if not os.path.exists(self.users_file):
            with open(self.users_file, "w") as f:
                json.dump({}, f)

    def _load_users(self) -> dict:
        try:
            with open(self.users_file, "r") as f:
                data = json.load(f)
                # Convert dict to UserProfile objects if needed, 
                # but for simplicity we keep as dict for storage
                return data
        except Exception:
            return {}

    def _save_users(self):
        with open(self.users_file, "w") as f:
            json.dump(self.users, f, indent=2)

    def get_or_create_user(self, user_id: str, name: str) -> UserProfile:
        if user_id in self.users:
            u_data = self.users[user_id]
            return UserProfile(
                id=u_data["id"],
                name=u_data["name"],
                interview_history=u_data.get("history", []),
                strengths=u_data.get("strengths", []),
                weaknesses=u_data.get("weaknesses", [])
            )
        
        # Create new
        new_user = UserProfile(id=user_id, name=name)
        self.users[user_id] = {
            "id": user_id,
            "name": name,
            "history": [],
            "strengths": [],
            "weaknesses": []
        }
        self._save_users()
        return new_user

    def update_user_stats(self, user_id: str, session_summary: dict):
        if user_id not in self.users:
            return
            
        u_data = self.users[user_id]
        
        # Update strengths/weaknesses
        current_strengths = set(u_data.get("strengths", []))
        current_weaknesses = set(u_data.get("weaknesses", []))
        
        # Extract from summary (which has list of tips)
        # This is a simplification; normally we'd analyze tags
        for tip in session_summary.get("strengths", []):
             if tip: current_strengths.add(str(tip)[:50]) # Truncate
             
        for tip in session_summary.get("weaknesses", []):
             if tip: current_weaknesses.add(str(tip)[:50])
             
        u_data["strengths"] = list(current_strengths)
        u_data["weaknesses"] = list(current_weaknesses)
        u_data["history"].append(session_summary.get("date", str(datetime.now().date())))
        
        self._save_users()
