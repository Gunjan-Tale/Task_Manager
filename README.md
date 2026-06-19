# 🧠 Smart Task Tracker

A modern, highly interactive, and beautiful personal goal and task management web application. It features a lightweight **Flask** backend coupled with a premium, responsive **glassmorphic dark-theme** single-page frontend.

---

## ✨ Features

- **⚡ Single-Page App (SPA) Interactivity**: Add goals, write subtasks, check them off, or delete items instantly via AJAX (Fetch API) requests without any page reloads.
- **💎 Premium Glassmorphism Design**: High-fidelity dark mode utilizing CSS variables, glowing blurred ambient gradients, and sleek translucent layers (`backdrop-filter: blur()`).
- **🔥 Gamification & Streaks**: Automatically tracks your daily completion streak. Completing all subtasks and completing a goal triggers a visual confetti explosion and increments your streak counter.
- **📊 Interactive Analytics Dashboard**:
  - **Doughnut Chart**: Shows priority distribution (High, Medium, and Low).
  - **Line Chart**: Tracks your daily completion productivity trends over time.
  - Interactive cards showing Total, Pending, and Completed goals.
- **🛡️ Robust & Fault-Tolerant**: Self-healing JSON database handlers and defensive payload parsing protect the application from failing or entering package reload loops.

---

## 🛠️ Technology Stack

- **Backend**: Python, Flask
- **Frontend**: Semantic HTML5, CSS3 (Vanilla grid/flex layouts & custom animations)
- **Libraries**:
  - [Chart.js](https://www.chartjs.org/) (for interactive graphing)
  - [Boxicons](https://boxicons.com/) (for modern iconography)
  - [Canvas Confetti](https://github.com/catdad/canvas-confetti) (for streak celebrations)

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have **Python 3.7+** installed on your system.

### 2. Installation
Install the Flask framework dependency:
```bash
pip install flask
```

### 3. Run the Application
Start the local development server:
```bash
python app.py
```

Once running, open your web browser and navigate to:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 📁 Project Structure

```text
Smart_Task_Tracker/
│
├── app.py                # Flask server, API controllers, and data storage logic
├── goals_data.json       # JSON file database (contains tasks and streak statistics)
│
├── templates/
│   └── index.html        # Main SPA HTML5 page layout
│
└── static/
    ├── css/
    │   └── styles.css    # Responsive styles, glassmorphic themes, and animations
    └── js/
        └── app.js        # Reactive client-side JS, AJAX requests, and Chart.js setup
```
