// ==========================================================================
// 🚀 Global Application State
// ==========================================================================
let appData = {
    goals: [],
    gamification: { streak: 0, last_completed_date: null }
};
let activeTab = 'dashboard';
let priorityChart = null;
let productivityChart = null;

// Set default due date in form to today
document.addEventListener('DOMContentLoaded', () => {
    const todayStr = new Date().toISOString().split('T')[0];
    document.getElementById('goal-due-date').min = todayStr;
    document.getElementById('goal-due-date').value = todayStr;

    // Load initial data
    fetchData();
});

// ==========================================================================
// 📁 REST API Integrations
// ==========================================================================
async function fetchData() {
    try {
        const response = await fetch('/api/data');
        if (!response.ok) throw new Error('Failed to load data');
        appData = await response.json();
        
        renderUI();
    } catch (error) {
        console.error(error);
        showToast('Error loading goal tracker data.', true);
    }
}

async function handleNewGoal(event) {
    event.preventDefault();
    const title = document.getElementById('goal-title').value.trim();
    const priority = document.getElementById('goal-priority').value;
    const dueDate = document.getElementById('goal-due-date').value;

    if (!title) return;

    try {
        const response = await fetch('/api/goals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, priority, due_date: dueDate })
        });
        if (!response.ok) throw new Error('Failed to add goal');
        
        appData = await response.json();
        showToast('🎯 Goal added successfully!');
        
        // Reset form
        document.getElementById('goal-title').value = '';
        const todayStr = new Date().toISOString().split('T')[0];
        document.getElementById('goal-due-date').value = todayStr;
        
        renderUI();
    } catch (error) {
        console.error(error);
        showToast('Failed to add new goal.', true);
    }
}

async function toggleSubtask(goalIdx, subIdx, checked) {
    try {
        const response = await fetch(`/api/goals/${goalIdx}/subtasks/${subIdx}/toggle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: checked })
        });
        if (!response.ok) throw new Error('Failed to update subtask');
        appData = await response.json();
        renderUI();
    } catch (error) {
        console.error(error);
        showToast('Failed to update sub-task status.', true);
    }
}

async function addSubtask(event, goalIdx) {
    event.preventDefault();
    const form = event.target;
    const input = form.querySelector('input');
    const title = input.value.trim();
    
    if (!title) return;

    try {
        const response = await fetch(`/api/goals/${goalIdx}/subtasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title })
        });
        if (!response.ok) throw new Error('Failed to add subtask');
        appData = await response.json();
        input.value = '';
        renderUI();
    } catch (error) {
        console.error(error);
        showToast('Failed to add sub-task.', true);
    }
}

async function completeGoal(goalIdx) {
    try {
        const response = await fetch(`/api/goals/${goalIdx}/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'Completed' })
        });
        
        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Failed to complete goal');
        }
        
        const result = await response.json();
        appData = result.data;
        
        // Trigger confetti celebration on streak increase or goal milestone
        if (result.streak_celebration) {
            triggerConfettiCelebration();
            showToast('🔥 Daily Streak Updated! Awesome work!');
        } else {
            showToast('✅ Goal marked as completed!');
        }
        
        renderUI();
    } catch (error) {
        console.error(error);
        showToast(error.message, true);
    }
}

async function resetGoal(goalIdx) {
    try {
        const response = await fetch(`/api/goals/${goalIdx}/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'Pending' })
        });
        if (!response.ok) throw new Error('Failed to reset goal');
        const result = await response.json();
        appData = result.data;
        showToast('🔄 Goal reset to pending.');
        renderUI();
    } catch (error) {
        console.error(error);
        showToast('Failed to reset goal.', true);
    }
}

async function deleteGoal(goalIdx) {
    try {
        const response = await fetch(`/api/goals/${goalIdx}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete goal');
        appData = await response.json();
        showToast('🗑️ Goal deleted successfully.');
        renderUI();
    } catch (error) {
        console.error(error);
        showToast('Failed to delete goal.', true);
    }
}

// ==========================================================================
// 🎨 Rendering UI Elements
// ==========================================================================
function renderUI() {
    // 1. Render Streak
    const streak = appData.gamification?.streak || 0;
    const streakBadge = document.getElementById('streak-badge');
    const streakCount = document.getElementById('streak-count');
    
    if (streak > 0) {
        streakCount.innerText = `${streak} Day${streak > 1 ? 's' : ''}`;
        streakBadge.style.display = 'flex';
    } else {
        streakBadge.style.display = 'none';
    }

    // 2. Render Goals Sections
    const pendingList = document.getElementById('pending-goals-list');
    const completedList = document.getElementById('completed-goals-list');
    
    pendingList.innerHTML = '';
    completedList.innerHTML = '';

    const goals = appData.goals || [];
    
    // Split into categories with their original index to avoid index misalignment in API calls
    const indexedGoals = goals.map((goal, idx) => ({ goal, idx }));
    
    const pending = indexedGoals.filter(item => item.goal.status === 'Pending');
    const completed = indexedGoals.filter(item => item.goal.status === 'Completed');

    // Sort Pending: Due date ascending (closest first)
    pending.sort((a, b) => {
        const dateA = a.goal.due_date || '9999-12-31';
        const dateB = b.goal.due_date || '9999-12-31';
        return dateA.localeCompare(dateB);
    });

    // Sort Completed: Completion date descending (most recent first)
    completed.sort((a, b) => {
        const dateA = a.goal.completed_at || '1970-01-01';
        const dateB = b.goal.completed_at || '1970-01-01';
        return dateB.localeCompare(dateA);
    });

    // Render Pending Goals
    if (pending.length === 0) {
        pendingList.innerHTML = `
            <div class="empty-state">
                <i class="bx bx-check-double"></i>
                <h4>All goals completed!</h4>
                <p>Outstanding job. You are fully caught up!</p>
            </div>
        `;
    } else {
        pending.forEach(item => {
            pendingList.appendChild(createGoalCardHTML(item.goal, item.idx));
        });
    }

    // Render Completed Goals
    if (completed.length === 0) {
        completedList.innerHTML = `
            <div class="empty-state">
                <i class="bx bx-task-x"></i>
                <h4>No completed goals</h4>
                <p>Start ticking off tasks to complete your goals!</p>
            </div>
        `;
    } else {
        completed.forEach(item => {
            completedList.appendChild(createGoalCardHTML(item.goal, item.idx));
        });
    }

    // 3. Update Analytics values
    document.getElementById('metric-total').innerText = goals.length;
    document.getElementById('metric-completed').innerText = completed.length;
    document.getElementById('metric-pending').innerText = pending.length;

    // 4. Update Charts
    updateAnalyticsCharts();
}

function parseLocalDate(dateStr) {
    if (!dateStr) return null;
    const parts = dateStr.split('-');
    if (parts.length !== 3) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

function createGoalCardHTML(goal, originalIdx) {
    const card = document.createElement('div');
    card.className = `goal-card priority-${goal.priority.toLowerCase()}`;
    
    // Card Header
    const header = document.createElement('div');
    header.className = 'goal-card-header';
    header.innerHTML = `
        <h4 class="goal-card-title">🎯 ${escapeHTML(goal.title)}</h4>
        <span class="priority-tag ${goal.priority.toLowerCase()}">${goal.priority}</span>
    `;
    card.appendChild(header);

    // Due Date Banner
    const dueBlock = document.createElement('div');
    if (goal.status === 'Completed') {
        dueBlock.className = 'due-status completed';
        dueBlock.innerHTML = `<i class='bx bx-check'></i> Completed on ${formatDateString(goal.completed_at)}`;
    } else {
        const dueDate = parseLocalDate(goal.due_date);
        const today = new Date();
        today.setHours(0,0,0,0);
        
        if (dueDate) {
            dueDate.setHours(0,0,0,0);
            if (dueDate < today) {
                dueBlock.className = 'due-status overdue';
                dueBlock.innerHTML = `<i class='bx bx-error-circle'></i> Overdue! Was due ${formatDateString(goal.due_date)}`;
            } else if (dueDate.getTime() === today.getTime()) {
                dueBlock.className = 'due-status today';
                dueBlock.innerHTML = `<i class='bx bx-time-five'></i> Due Today!`;
            } else {
                dueBlock.className = 'due-status pending';
                dueBlock.innerHTML = `<i class='bx bx-calendar'></i> Due on ${formatDateString(goal.due_date)}`;
            }
        } else {
            dueBlock.className = 'due-status pending';
            dueBlock.innerHTML = `<i class='bx bx-calendar-x'></i> No due date`;
        }
    }
    card.appendChild(dueBlock);

    // Subtasks Block (if pending)
    if (goal.status === 'Pending') {
        const subtasksSection = document.createElement('div');
        subtasksSection.className = 'subtasks-section';
        
        const subtasksTitle = document.createElement('div');
        subtasksTitle.className = 'subtasks-header';
        subtasksTitle.innerText = 'Sub-tasks';
        subtasksSection.appendChild(subtasksTitle);

        const subtaskList = document.createElement('div');
        subtaskList.className = 'subtasks-list';
        
        const subtasks = goal.subtasks || [];
        if (subtasks.length === 0) {
            subtaskList.innerHTML = `<span style="font-size:0.8rem; color:var(--text-muted);">No sub-tasks yet.</span>`;
        } else {
            subtasks.forEach((sub, subIdx) => {
                const subItem = document.createElement('div');
                const isComp = sub.status === 'Completed';
                subItem.className = `subtask-item ${isComp ? 'completed' : ''}`;
                
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.className = 'subtask-checkbox';
                checkbox.checked = isComp;
                checkbox.onchange = (e) => toggleSubtask(originalIdx, subIdx, e.target.checked);
                
                const span = document.createElement('span');
                span.innerText = sub.title;

                subItem.appendChild(checkbox);
                subItem.appendChild(span);
                subtaskList.appendChild(subItem);
            });
        }
        subtasksSection.appendChild(subtaskList);

        // Add subtask inline form
        const addSubForm = document.createElement('form');
        addSubForm.className = 'add-subtask-form';
        addSubForm.onsubmit = (e) => addSubtask(e, originalIdx);
        addSubForm.innerHTML = `
            <input type="text" placeholder="Add sub-task..." required>
            <button type="submit" class="btn btn-secondary btn-mini"><i class='bx bx-plus'></i></button>
        `;
        subtasksSection.appendChild(addSubForm);
        card.appendChild(subtasksSection);
    }

    // Actions Footer
    const footer = document.createElement('div');
    footer.className = 'goal-card-actions';
    
    if (goal.status === 'Pending') {
        const allSubsComplete = (goal.subtasks || []).every(s => s.status === 'Completed');
        const completeBtn = document.createElement('button');
        completeBtn.className = 'btn btn-primary';
        completeBtn.innerHTML = "<i class='bx bx-check'></i> Mark Completed";
        completeBtn.onclick = () => completeGoal(originalIdx);
        
        // If not all subtasks completed, show visual cue but alert user on click
        if (!allSubsComplete && (goal.subtasks || []).length > 0) {
            completeBtn.style.opacity = '0.6';
        }
        footer.appendChild(completeBtn);
    } else {
        const resetBtn = document.createElement('button');
        resetBtn.className = 'btn btn-secondary';
        resetBtn.innerHTML = "<i class='bx bx-undo'></i> Reset Pending";
        resetBtn.onclick = () => resetGoal(originalIdx);
        footer.appendChild(resetBtn);
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-danger';
    deleteBtn.innerHTML = "<i class='bx bx-trash'></i>";
    deleteBtn.title = "Delete Goal";
    deleteBtn.onclick = () => deleteGoal(originalIdx);
    footer.appendChild(deleteBtn);

    card.appendChild(footer);

    return card;
}

// ==========================================================================
// 📊 Charts Generation & Updates
// ==========================================================================
function updateAnalyticsCharts() {
    const goals = appData.goals || [];
    
    // Destroy charts if they exist before drawing new ones
    if (priorityChart) priorityChart.destroy();
    if (productivityChart) productivityChart.destroy();

    if (goals.length === 0) return;

    // --- Chart 1: Priority Distribution ---
    const priorities = { High: 0, Medium: 0, Low: 0 };
    goals.forEach(g => {
        if (priorities[g.priority] !== undefined) {
            priorities[g.priority]++;
        }
    });

    const ctxPriority = document.getElementById('priority-chart').getContext('2d');
    priorityChart = new Chart(ctxPriority, {
        type: 'doughnut',
        data: {
            labels: ['High', 'Medium', 'Low'],
            datasets: [{
                data: [priorities.High, priorities.Medium, priorities.Low],
                backgroundColor: [
                    'rgba(239, 68, 68, 0.7)',
                    'rgba(249, 115, 22, 0.7)',
                    'rgba(6, 182, 212, 0.7)'
                ],
                borderColor: [
                    '#ef4444',
                    '#f97316',
                    '#06b6d4'
                ],
                borderWidth: 1.5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#e5e7eb', font: { family: 'Inter', size: 12 } }
                }
            }
        }
    });

    // --- Chart 2: Productivity Over Time ---
    const completedGoals = goals.filter(g => g.status === 'Completed' && g.completed_at);
    
    // Group completions by day
    const completionsMap = {};
    completedGoals.forEach(g => {
        const dateStr = g.completed_at;
        completionsMap[dateStr] = (completionsMap[dateStr] || 0) + 1;
    });

    // Generate past 7 days labels to show a clear trend, sorting dates chronologically
    const sortedDates = Object.keys(completionsMap).sort();
    
    let chartLabels = [];
    let chartValues = [];
    
    if (sortedDates.length > 0) {
        chartLabels = sortedDates.map(d => formatDateString(d));
        chartValues = sortedDates.map(d => completionsMap[d]);
    } else {
        // Fallback placeholder to not leave chart completely blank
        chartLabels = ['No completions yet'];
        chartValues = [0];
    }

    const ctxProductivity = document.getElementById('productivity-chart').getContext('2d');
    
    // Gradient fill under the line chart
    const gradient = ctxProductivity.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(139, 92, 246, 0.4)');
    gradient.addColorStop(1, 'rgba(139, 92, 246, 0)');

    productivityChart = new Chart(ctxProductivity, {
        type: 'line',
        data: {
            labels: chartLabels,
            datasets: [{
                label: 'Goals Completed',
                data: chartValues,
                borderColor: '#8b5cf6',
                borderWidth: 3,
                backgroundColor: gradient,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#8b5cf6',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#9ca3af' }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: {
                        color: '#9ca3af',
                        stepSize: 1,
                        precision: 0
                    },
                    min: 0
                }
            }
        }
    });
}

// ==========================================================================
// 🛠️ Utility Functions
// ==========================================================================
function switchTab(tabName) {
    activeTab = tabName;
    
    // Toggle active classes on nav
    document.getElementById('nav-dashboard').classList.toggle('active', tabName === 'dashboard');
    document.getElementById('nav-analytics').classList.toggle('active', tabName === 'analytics');

    // Toggle active classes on views
    document.getElementById('view-dashboard').classList.toggle('active', tabName === 'dashboard');
    document.getElementById('view-analytics').classList.toggle('active', tabName === 'analytics');

    // Toggle header texts
    const title = document.getElementById('current-tab-title');
    const subtitle = document.getElementById('current-tab-subtitle');

    if (tabName === 'dashboard') {
        title.innerText = '🚀 Your Goals Dashboard';
        subtitle.innerText = 'Your all-in-one personal goal and task manager';
    } else {
        title.innerText = '📊 Analytics Dashboard';
        subtitle.innerText = 'Track priorities, streak counts, and progress trends';
        // Force charts resize check
        if (priorityChart) priorityChart.resize();
        if (productivityChart) productivityChart.resize();
    }
}

function showToast(message, isError = false) {
    const toast = document.getElementById('toast-notification');
    const msgSpan = document.getElementById('toast-message');
    const icon = toast.querySelector('.toast-icon');

    msgSpan.innerText = message;
    
    if (isError) {
        toast.style.borderColor = '#ef4444';
        toast.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.4), 0 0 20px rgba(239, 68, 68, 0.25)';
        icon.className = 'bx bx-error-circle toast-icon';
        icon.style.color = '#ef4444';
    } else {
        toast.style.borderColor = '#8b5cf6';
        toast.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.4), 0 0 20px rgba(139, 92, 246, 0.25)';
        icon.className = 'bx bx-info-circle toast-icon';
        icon.style.color = '#8b5cf6';
    }

    toast.classList.add('show');
    
    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function triggerConfettiCelebration() {
    confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#8b5cf6', '#06b6d4', '#10b981', '#f97316', '#ff007f']
    });
}

function formatDateString(dateStr) {
    if (!dateStr) return '';
    const date = parseLocalDate(dateStr);
    if (!date) return dateStr;
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

function escapeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
