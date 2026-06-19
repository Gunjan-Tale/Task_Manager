import os
import json
from datetime import datetime, timedelta
# pyrefly: ignore [missing-import]
from flask import Flask, jsonify, request, render_template

app = Flask(__name__)
DATA_FILE = "goals_data.json"

def load_data():
    """Loads goals and gamification stats from JSON file."""
    if not os.path.exists(DATA_FILE):
        return {"goals": [], "gamification": {"streak": 0, "last_completed_date": None}}
    try:
        with open(DATA_FILE, "r") as f:
            if os.path.getsize(DATA_FILE) == 0:
                return {"goals": [], "gamification": {"streak": 0, "last_completed_date": None}}
            data = json.load(f)
            if "gamification" not in data:
                data["gamification"] = {"streak": 0, "last_completed_date": None}
            if "goals" not in data:
                data["goals"] = []
            return data
    except (json.JSONDecodeError, IOError):
        return {"goals": [], "gamification": {"streak": 0, "last_completed_date": None}}

def save_data(data):
    """Saves the goals and stats back to JSON file."""
    with open(DATA_FILE, "w") as f:
        json.dump(data, f, indent=4)

def update_streak(data):
    """Updates the completion streak. Returns True if streak is incremented/changed."""
    today_str = datetime.now().strftime("%Y-%m-%d")
    gamification = data.setdefault("gamification", {"streak": 0, "last_completed_date": None})
    last_completed_str = gamification.get("last_completed_date")

    if last_completed_str == today_str:
        return False  # Already completed a goal today

    if last_completed_str:
        try:
            last_completed_date = datetime.strptime(last_completed_str, "%Y-%m-%d").date()
            yesterday = datetime.now().date() - timedelta(days=1)
            if last_completed_date == yesterday:
                gamification["streak"] += 1
            else:
                gamification["streak"] = 1
        except Exception:
            gamification["streak"] = 1
    else:
        gamification["streak"] = 1

    gamification["last_completed_date"] = today_str
    return True

# --- Pages ---
@app.route('/')
def index():
    return render_template('index.html')

# --- API Endpoints ---
@app.route('/api/data', methods=['GET'])
def get_data():
    return jsonify(load_data())

@app.route('/api/goals', methods=['POST'])
def add_goal():
    req_data = request.get_json(silent=True) or {}
    title = req_data.get('title', '').strip()
    priority = req_data.get('priority', 'Medium')
    due_date = req_data.get('due_date')
    
    if not title:
        return jsonify({"error": "Title is required"}), 400

    data = load_data()
    new_goal = {
        "title": title,
        "priority": priority,
        "due_date": due_date,
        "status": "Pending",
        "created_at": datetime.now().strftime("%Y-%m-%d"),
        "completed_at": None,
        "subtasks": []
    }
    data["goals"].append(new_goal)
    save_data(data)
    return jsonify(data)

@app.route('/api/goals/<int:goal_idx>/complete', methods=['POST'])
def toggle_goal_complete(goal_idx):
    req_data = request.get_json(silent=True) or {}
    status = req_data.get('status', 'Completed')
    
    data = load_data()
    if goal_idx < 0 or goal_idx >= len(data["goals"]):
        return jsonify({"error": "Goal not found"}), 404
        
    goal = data["goals"][goal_idx]
    
    if status == 'Completed':
        # Verify subtasks are all completed
        all_subs_complete = all(s.get('status') == 'Completed' for s in goal.get('subtasks', []))
        if not all_subs_complete:
            return jsonify({"error": "All sub-tasks must be completed first!"}), 400
            
        goal["status"] = "Completed"
        goal["completed_at"] = datetime.now().strftime("%Y-%m-%d")
        streak_updated = update_streak(data)
        save_data(data)
        return jsonify({"data": data, "streak_celebration": streak_updated})
    else:
        goal["status"] = "Pending"
        goal["completed_at"] = None
        save_data(data)
        return jsonify({"data": data, "streak_celebration": False})

@app.route('/api/goals/<int:goal_idx>', methods=['DELETE'])
def delete_goal(goal_idx):
    data = load_data()
    if goal_idx < 0 or goal_idx >= len(data["goals"]):
        return jsonify({"error": "Goal not found"}), 404
        
    data["goals"].pop(goal_idx)
    save_data(data)
    return jsonify(data)

@app.route('/api/goals/<int:goal_idx>/subtasks', methods=['POST'])
def add_subtask(goal_idx):
    req_data = request.get_json(silent=True) or {}
    title = req_data.get('title', '').strip()
    
    if not title:
        return jsonify({"error": "Sub-task title is required"}), 400
        
    data = load_data()
    if goal_idx < 0 or goal_idx >= len(data["goals"]):
        return jsonify({"error": "Goal not found"}), 404
        
    goal = data["goals"][goal_idx]
    if "subtasks" not in goal:
        goal["subtasks"] = []
        
    goal["subtasks"].append({"title": title, "status": "Pending"})
    save_data(data)
    return jsonify(data)

@app.route('/api/goals/<int:goal_idx>/subtasks/<int:sub_idx>/toggle', methods=['POST'])
def toggle_subtask(goal_idx, sub_idx):
    req_data = request.get_json(silent=True) or {}
    completed = req_data.get('completed', False)
    
    data = load_data()
    if goal_idx < 0 or goal_idx >= len(data["goals"]):
        return jsonify({"error": "Goal not found"}), 404
        
    goal = data["goals"][goal_idx]
    subtasks = goal.get("subtasks", [])
    if sub_idx < 0 or sub_idx >= len(subtasks):
        return jsonify({"error": "Sub-task not found"}), 404
        
    subtasks[sub_idx]["status"] = "Completed" if completed else "Pending"
    save_data(data)
    return jsonify(data)

if __name__ == '__main__':
    # Running Flask with use_reloader=False prevents python packaging reloader watchdog loops.
    app.run(debug=True, host='127.0.0.1', port=5000, use_reloader=False)