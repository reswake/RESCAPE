// ========================================
// APP STATE & DATA
// ========================================

const APP = {
    currentDate: new Date(),
    currentView: 'overview',
    selectedCategory: null,
    selectedTaskId: null,
    editingTaskId: null,
    tasks: {},
    goals: [],
    projects: [
        { id: 'default', name: 'Мои задачи', icon: '📋', color: '#4a7cff' }
    ]
};

const CATEGORIES = {
    work: {
        label: 'Работа',
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
        color: '#4a7cff'
    },
    study: {
        label: 'Обучение',
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
        color: '#9366ff'
    },
    health: {
        label: 'Здоровье',
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
        color: '#4ade80'
    },
    personal: {
        label: 'Личное',
        icon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
        color: '#ff66b2'
    }
};

// ========================================
// UTILITIES
// ========================================

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getAllTasks() {
    const all = [];
    Object.values(APP.tasks).forEach(list => {
        if (Array.isArray(list)) {
            all.push(...list);
        }
    });
    return all;
}

function getGoalName(goalId) {
    if (!goalId) return null;
    const goal = APP.goals.find(g => g.id === goalId);
    return goal ? goal.name : null;
}

function formatTime(time) {
    if (!time) return '--:--';
    return time;
}

function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

function getWeekDays(date) {
    const days = [];
    const current = new Date(date);
    const day = current.getDay();
    const diff = current.getDate() - day + (day === 0 ? -6 : 1);
    current.setDate(diff);
    
    for (let i = 0; i < 7; i++) {
        days.push(new Date(current));
        current.setDate(current.getDate() + 1);
    }
    return days;
}

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
                'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const DAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

// ========================================
// STORAGE
// ========================================

function saveData() {
    const payload = {
        tasks: APP.tasks,
        goals: APP.goals
    };
    localStorage.setItem('rescapeData', JSON.stringify(payload));
}

function loadData() {
    const data = localStorage.getItem('rescapeData');
    if (data) {
        try {
            const parsed = JSON.parse(data);
            if (parsed && (parsed.tasks || parsed.goals)) {
                APP.tasks = parsed.tasks || {};
                APP.goals = parsed.goals || [];
            } else {
                // Поддержка старого формата без целей
                APP.tasks = parsed || {};
                APP.goals = [];
            }
        } catch (e) {
            console.error('Error loading data:', e);
        }
    }
}

function exportData() {
    const dataStr = JSON.stringify({
        tasks: APP.tasks,
        goals: APP.goals
    }, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rescape-backup-${getDateKey(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
}

function importData(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const parsed = JSON.parse(e.target.result);
            if (parsed && (parsed.tasks || parsed.goals)) {
                APP.tasks = parsed.tasks || {};
                APP.goals = parsed.goals || [];
            } else {
                APP.tasks = parsed || {};
                APP.goals = [];
            }
            saveData();
            renderAll();
            showAlert('Успешно', 'Данные успешно импортированы!');
        } catch (err) {
            showAlert('Ошибка', 'Не удалось импортировать данные. Проверьте формат файла.');
        }
    };
    reader.readAsText(file);
}

function clearAllData() {
    showConfirm('Очистить все данные?', 'Все ваши задачи будут безвозвратно удалены.', () => {
        APP.tasks = {};
        APP.goals = [];
        saveData();
        renderAll();
        showAlert('Готово', 'Все данные удалены.');
    });
}

// ========================================
// TASK MANAGEMENT
// ========================================

function getTasksForDate(date) {
    const key = getDateKey(date);
    return APP.tasks[key] || [];
}

function addTask(taskData) {
    const key = getDateKey(APP.currentDate);
    if (!APP.tasks[key]) APP.tasks[key] = [];
    
    const task = {
        id: generateId(),
        name: taskData.name,
        type: taskData.type,
        priority: taskData.priority || 3,
        startTime: taskData.startTime || '09:00',
        endTime: taskData.endTime || '10:00',
        description: taskData.description || '',
        completion: 0,
        checklist: [],
        goalId: taskData.goalId || null,
        createdAt: new Date().toISOString()
    };
    
    APP.tasks[key].push(task);
    saveData();
    return task;
}

function updateTask(taskId, updates) {
    const key = getDateKey(APP.currentDate);
    const tasks = APP.tasks[key];
    if (tasks) {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            Object.assign(task, updates);
        saveData();
            return task;
        }
    }
    return null;
}

function deleteTask(taskId) {
    const key = getDateKey(APP.currentDate);
    if (APP.tasks[key]) {
        APP.tasks[key] = APP.tasks[key].filter(t => t.id !== taskId);
        saveData();
    }
}

function duplicateTask(taskId) {
    const key = getDateKey(APP.currentDate);
    const tasks = APP.tasks[key];
    if (tasks) {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            const newTask = {
                ...task,
                id: generateId(),
                name: task.name + ' (copy)',
                completion: 0,
                checklist: task.checklist.map(item => ({ ...item, checked: false })),
                createdAt: new Date().toISOString()
            };
            tasks.push(newTask);
            saveData();
            return newTask;
        }
    }
    return null;
}

function getTask(taskId) {
    const key = getDateKey(APP.currentDate);
    const tasks = APP.tasks[key];
    return tasks ? tasks.find(t => t.id === taskId) : null;
}

function addChecklistItem(taskId, text) {
    const task = getTask(taskId);
        if (task) {
        task.checklist.push({
            id: generateId(),
            text: text,
            checked: false
        });
            saveData();
        return task;
    }
    return null;
}

function toggleChecklistItem(taskId, itemId) {
    const task = getTask(taskId);
    if (task) {
        const item = task.checklist.find(i => i.id === itemId);
        if (item) {
            item.checked = !item.checked;
            // Update completion based on checklist
            if (task.checklist.length > 0) {
                const checked = task.checklist.filter(i => i.checked).length;
                task.completion = Math.round((checked / task.checklist.length) * 100);
            }
            saveData();
            return task;
        }
    }
    return null;
}

function deleteChecklistItem(taskId, itemId) {
    const task = getTask(taskId);
    if (task) {
        task.checklist = task.checklist.filter(i => i.id !== itemId);
        // Update completion based on checklist
        if (task.checklist.length > 0) {
            const checked = task.checklist.filter(i => i.checked).length;
            task.completion = Math.round((checked / task.checklist.length) * 100);
        } else {
            task.completion = 0;
        }
        saveData();
        return task;
    }
    return null;
}

// ========================================
// GOAL MANAGEMENT
// ========================================

function addGoal(name) {
    const goal = {
        id: generateId(),
        name,
        completed: false,
        createdAt: new Date().toISOString()
    };
    APP.goals.push(goal);
    saveData();
    return goal;
}

function updateGoal(goalId, updates) {
    const goal = APP.goals.find(g => g.id === goalId);
    if (goal) {
        Object.assign(goal, updates);
        saveData();
        return goal;
    }
    return null;
}

function deleteGoal(goalId) {
    APP.goals = APP.goals.filter(g => g.id !== goalId);
    // Удаляем привязку целей у задач
    Object.keys(APP.tasks).forEach(key => {
        APP.tasks[key] = APP.tasks[key].map(task => {
            if (task.goalId === goalId) {
                return { ...task, goalId: null };
            }
            return task;
        });
    });
    saveData();
}

function toggleGoalStatus(goalId) {
    const goal = APP.goals.find(g => g.id === goalId);
    if (goal) {
        goal.completed = !goal.completed;
        saveData();
        return goal;
    }
    return null;
}

function getGoalProgress(goalId) {
    const tasks = getAllTasks().filter(t => t.goalId === goalId);
    const completed = tasks.filter(t => t.completion >= 100).length;
    return {
        total: tasks.length,
        completed,
        percent: tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0
    };
}

// ========================================
// STATISTICS
// ========================================

function calculateDayStats(date) {
    const tasks = getTasksForDate(date);
    if (tasks.length === 0) {
        return { avgCompletion: 0, tasksCount: 0, status: '—' };
    }

    const avg = tasks.reduce((sum, t) => sum + t.completion, 0) / tasks.length;
    let status = '—';
    if (avg >= 80) status = 'Отлично';
    else if (avg >= 50) status = 'Хорошо';
    else if (avg > 0) status = 'Плохо';

    return {
        avgCompletion: Math.round(avg),
        tasksCount: tasks.length,
        status
    };
}

function getWeekStats() {
    const stats = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dayStats = calculateDayStats(date);
        stats.push({
            date,
            completion: dayStats.avgCompletion,
            tasks: dayStats.tasksCount
        });
    }
    return stats;
}

function getCategoryStats() {
    const stats = {};
    Object.keys(CATEGORIES).forEach(cat => {
        stats[cat] = { count: 0, totalCompletion: 0 };
    });
    
    for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const tasks = getTasksForDate(date);
        tasks.forEach(task => {
            if (stats[task.type]) {
                stats[task.type].count++;
                stats[task.type].totalCompletion += task.completion;
            }
        });
    }
    
    return stats;
}

function updateCategoryCounts() {
    const tasks = getAllTasks();
    const counts = { work: 0, personal: 0, study: 0, health: 0 };
    tasks.forEach(t => {
        if (counts.hasOwnProperty(t.type)) counts[t.type]++;
    });
    
    Object.keys(counts).forEach(cat => {
        const el = document.getElementById(`${cat}Count`);
        if (el) el.textContent = counts[cat];
    });
}

function updateCategorySelection() {
    document.querySelectorAll('.category-item').forEach(item => {
        item.classList.toggle('active', APP.selectedCategory === item.dataset.category);
    });
}

// ========================================
// MODALS
// ========================================

let confirmCallback = null;
let editingGoalId = null;

function showConfirm(title, message, onConfirm) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    confirmCallback = onConfirm;
    document.getElementById('confirmModal').classList.add('active');
}

function hideConfirm() {
    document.getElementById('confirmModal').classList.remove('active');
    confirmCallback = null;
}

function showAlert(title, message) {
    document.getElementById('alertTitle').textContent = title;
    document.getElementById('alertMessage').textContent = message;
    document.getElementById('alertModal').classList.add('active');
}

function hideAlert() {
    document.getElementById('alertModal').classList.remove('active');
}

function showTaskFormError(msg) {
    const el = document.getElementById('taskFormError');
    el.textContent = msg;
    el.classList.add('show');
}

function hideTaskFormError() {
    document.getElementById('taskFormError').classList.remove('show');
}

function openTaskModal(taskId = null) {
    APP.editingTaskId = taskId;
    const modal = document.getElementById('taskModal');
    
    hideTaskFormError();
    
    if (taskId) {
        const task = getTask(taskId);
        if (task) {
            document.getElementById('modalTitle').textContent = 'Редактировать задачу';
            document.getElementById('taskName').value = task.name;
            document.getElementById('taskStartTime').value = task.startTime;
            document.getElementById('taskEndTime').value = task.endTime;
            document.getElementById('taskDescription').value = task.description || '';
            
            // Select category
            document.querySelectorAll('.cat-btn').forEach(btn => {
                btn.classList.toggle('selected', btn.dataset.type === task.type);
            });
            
            // Select priority
            document.querySelectorAll('.priority-btn').forEach(btn => {
                btn.classList.toggle('active', parseInt(btn.dataset.priority) === task.priority);
            });
            
            populateGoalSelect(task.goalId || '');
        }
    } else {
        document.getElementById('modalTitle').textContent = 'Новая задача';
        document.getElementById('taskName').value = '';
        document.getElementById('taskStartTime').value = '09:00';
        document.getElementById('taskEndTime').value = '10:00';
        document.getElementById('taskDescription').value = '';
        
        document.querySelectorAll('.cat-btn').forEach(btn => btn.classList.remove('selected'));
        document.querySelectorAll('.priority-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.priority === '3');
        });
        populateGoalSelect('');
    }
    
    modal.classList.add('active');
}

function closeTaskModal() {
    document.getElementById('taskModal').classList.remove('active');
    APP.editingTaskId = null;
}

function populateGoalSelect(selectedId = '') {
    const select = document.getElementById('taskGoal');
    if (!select) return;
    const options = ['<option value="">Без цели</option>'];
    APP.goals.forEach(goal => {
        const selectedAttr = goal.id === selectedId ? 'selected' : '';
        options.push(`<option value="${goal.id}" ${selectedAttr}>${goal.name}</option>`);
    });
    select.innerHTML = options.join('');
}

function openGoalModal(goalId = null) {
    editingGoalId = goalId;
    const modal = document.getElementById('goalModal');
    const titleEl = document.getElementById('goalModalTitle');
    const nameInput = document.getElementById('goalName');
    
    if (goalId) {
        const goal = APP.goals.find(g => g.id === goalId);
        titleEl.textContent = 'Редактировать цель';
        nameInput.value = goal ? goal.name : '';
    } else {
        titleEl.textContent = 'Новая цель';
        nameInput.value = '';
    }
    
    modal.classList.add('active');
    nameInput.focus();
}

function closeGoalModal() {
    document.getElementById('goalModal').classList.remove('active');
    editingGoalId = null;
}

function saveGoalFromModal() {
    const name = document.getElementById('goalName').value.trim();
    if (!name) {
        showAlert('Введите название', 'Укажите название цели.');
        return;
    }
    
    if (editingGoalId) {
        updateGoal(editingGoalId, { name });
    } else {
        addGoal(name);
    }
    closeGoalModal();
    renderGoals();
    populateGoalSelect();
}

function saveTaskFromModal() {
    const name = document.getElementById('taskName').value.trim();
    const startTime = document.getElementById('taskStartTime').value;
    const endTime = document.getElementById('taskEndTime').value;
    const description = document.getElementById('taskDescription').value.trim();
    const selectedCat = document.querySelector('.cat-btn.selected');
    const selectedPriority = document.querySelector('.priority-btn.active');
    const goalId = document.getElementById('taskGoal').value;
    
    if (!name) {
        showTaskFormError('Введите название задачи');
        return;
    }
    
    if (!selectedCat) {
        showTaskFormError('Выберите категорию');
        return;
    }
    
    const taskData = {
        name,
        type: selectedCat.dataset.type,
        priority: selectedPriority ? parseInt(selectedPriority.dataset.priority) : 3,
        startTime,
        endTime,
        description,
        goalId: goalId || null
    };
    
    if (APP.editingTaskId) {
        updateTask(APP.editingTaskId, taskData);
    } else {
        addTask(taskData);
    }
    
    closeTaskModal();
    renderAll();
}

// ========================================
// DETAIL PANEL
// ========================================

function openDetailPanel(taskId) {
    const task = getTask(taskId);
    if (!task) return;
    
    APP.selectedTaskId = taskId;
    
    document.getElementById('detailTitle').textContent = task.name;
    document.getElementById('taskTime').textContent = `${formatTime(task.startTime)} → ${formatTime(task.endTime)}`;
    document.getElementById('taskDescription').textContent = task.description || 'Нет описания';
    document.getElementById('detailCompletion').value = task.completion;
    document.getElementById('completionValue').textContent = `${task.completion}%`;
    
// Render checklist
    const checklistEl = document.getElementById('taskChecklist');
    checklistEl.innerHTML = task.checklist.map(item => `
        <div class="checklist-item ${item.checked ? 'checked' : ''}" data-item-id="${item.id}">
            <div class="checklist-checkbox">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12"/>
                                        </svg>
                            </div>
            <span class="checklist-text">${item.text}</span>
            <button class="checklist-delete" data-delete-id="${item.id}" title="Удалить">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                            </svg>
                        </button>
            </div>
        `).join('');
    
    // Render assignees (placeholder for now)
    document.getElementById('taskAssignees').innerHTML = `
        <div class="assignee-chip">
            <div class="avatar">Я</div>
            <span>Вы</span>
        </div>
    `;
    
    document.getElementById('detailPanel').classList.add('open');
}

function closeDetailPanel() {
    document.getElementById('detailPanel').classList.remove('open');
    APP.selectedTaskId = null;
}

// ========================================
// RENDERING
// ========================================

function renderAll() {
    renderHeader();
    renderWeekCalendar();
    renderCurrentView();
    updateCategoryCounts();
    updateCategorySelection();
}

function renderHeader() {
    const month = MONTHS[APP.currentDate.getMonth()];
    const year = APP.currentDate.getFullYear();
    document.getElementById('monthTitle').innerHTML = `${month} <span class="year">${year}</span>`;
    document.getElementById('weekLabel').textContent = `W${getWeekNumber(APP.currentDate)}`;
}

function renderWeekCalendar() {
    const days = getWeekDays(APP.currentDate);
    const today = new Date();
    const container = document.getElementById('weekCalendar');
    
    container.innerHTML = days.map(date => {
        const isToday = date.toDateString() === today.toDateString();
        const isActive = date.toDateString() === APP.currentDate.toDateString();
        const tasks = getTasksForDate(date);
        const hasTasks = tasks.length > 0;
        
        const classes = ['day-card'];
        if (isToday) classes.push('today');
        if (isActive) classes.push('active');
        if (hasTasks) classes.push('has-tasks');
        
        return `
            <div class="${classes.join(' ')}" data-date="${getDateKey(date)}">
                <div class="day-name">${DAYS_SHORT[date.getDay()]}</div>
                <div class="day-number">${date.getDate()}</div>
                ${hasTasks ? `<div class="day-badge">${tasks.length} задач</div>` : ''}
            </div>
        `;
    }).join('');
}

function renderCurrentView() {
    // Hide all views
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    
    // Show current view
    const viewEl = document.getElementById(`view-${APP.currentView}`);
    if (viewEl) viewEl.classList.add('active');
    
    switch (APP.currentView) {
        case 'overview':
            renderOverview();
            break;
        case 'analytics':
            renderAnalytics();
            break;
        case 'calendar':
            renderCalendar();
            break;
        case 'goals':
            renderGoals();
            break;
    }
}

function renderOverview() {
    const tasks = APP.selectedCategory ? getAllTasks() : getTasksForDate(APP.currentDate);
    const container = document.getElementById('columnsContainer');
    
    // Group tasks by category
    const grouped = {
        work: tasks.filter(t => t.type === 'work'),
        study: tasks.filter(t => t.type === 'study'),
        health: tasks.filter(t => t.type === 'health'),
        personal: tasks.filter(t => t.type === 'personal')
    };
    
    const categoriesOrder = ['work', 'study', 'health', 'personal'];
    const categoriesToShow = APP.selectedCategory 
        ? categoriesOrder.filter(cat => cat === APP.selectedCategory)
        : categoriesOrder;

    // Stretch column when single category is selected
    if (container) {
        container.classList.toggle('filtered', !!APP.selectedCategory);
    }

    container.innerHTML = categoriesToShow.map((category) => {
        const categoryTasks = grouped[category] || [];
        return `
        <div class="task-column">
            <div class="column-header">
                <div class="column-title">
                    <h3>${CATEGORIES[category].label}</h3>
                    <span class="column-count">${categoryTasks.length}</span>
                </div>
                <button class="add-task-btn" data-category="${category}">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="12" y1="5" x2="12" y2="19"/>
                        <line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                </button>
            </div>
            <div class="column-tasks">
                ${categoryTasks.length === 0 ? `
                    <div style="text-align: center; padding: 40px 20px; color: var(--text-muted);">
                        <p>Пока нет задач в этой категории</p>
                    </div>
                ` : categoryTasks.map(task => renderTaskCard(task)).join('')}
            </div>
        </div>
    `;
    }).join('');
}

function renderGoals() {
    const container = document.getElementById('goalsList');
    if (!container) return;
    
    if (APP.goals.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>Пока нет целей. Создайте первую, чтобы привязывать задачи.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = APP.goals.map(goal => {
        const progress = getGoalProgress(goal.id);
        return `
            <div class="goal-card ${goal.completed ? 'goal-completed' : ''}" data-goal-id="${goal.id}">
                <div class="goal-card-header">
                    <div class="goal-title">
                        <h3>${goal.name}</h3>
                        <span class="goal-status ${goal.completed ? 'done' : 'in-progress'}">
                            ${goal.completed ? 'Выполнена' : 'В процессе'}
                        </span>
                    </div>
                    <div class="goal-actions">
                        <button class="goal-btn goal-toggle">${goal.completed ? 'Снять выполнение' : 'Отметить выполненной'}</button>
                        <button class="goal-btn goal-edit">Изменить</button>
                        <button class="goal-btn danger goal-delete">Удалить</button>
                    </div>
                </div>
                <div class="goal-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${progress.percent}%;"></div>
                    </div>
                    <div class="progress-text">${progress.completed} из ${progress.total} задач выполнено (${progress.percent}%)</div>
                </div>
            </div>
        `;
    }).join('');
}

function getPriorityInfo(priority) {
    const priorities = {
        5: { label: 'Критический', color: '#ef4444', icon: '🔴' },
        4: { label: 'Высокий', color: '#f97316', icon: '🟠' },
        3: { label: 'Средний', color: '#eab308', icon: '🟡' },
        2: { label: 'Низкий', color: '#3b82f6', icon: '🔵' },
        1: { label: 'Минимальный', color: '#6b7280', icon: '⚪' }
    };
    return priorities[priority] || priorities[3];
}

function renderTaskCard(task) {
    const checklistProgress = task.checklist.length > 0 
        ? task.checklist.filter(i => i.checked).length + '/' + task.checklist.length
        : '';
    
    const priority = getPriorityInfo(task.priority);
    
    return `
        <div class="task-card ${task.type}" data-task-id="${task.id}">
            <div class="task-card-header">
                <div class="task-title">${task.name}</div>
                <div class="task-priority priority-${task.priority}" title="Приоритет: ${priority.label}">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                        <path d="M4 21V4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v17l-2.5-2L4 21z"/>
                    </svg>
                </div>
            </div>
            <div class="task-time">${formatTime(task.startTime)} → ${formatTime(task.endTime)}</div>
            <div class="task-meta">
                <div class="task-tags">
                    ${task.goalId ? `
                        <span class="task-tag goal-tag">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="9"/>
                                <circle cx="12" cy="12" r="3"/>
                            </svg>
                            ${getGoalName(task.goalId) || 'Цель'}
                        </span>
                    ` : ''}
                    ${task.checklist.length > 0 ? `
                        <span class="task-tag">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="9 11 12 14 22 4"/>
                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                            </svg>
                            ${checklistProgress}
                        </span>
                    ` : ''}
                    ${task.completion === 100 ? `
                        <span class="task-status going">✓ Готово</span>
                    ` : ''}
                </div>
                <div class="task-assignees">
                    <div class="assignee-avatar">Я</div>
                </div>
            </div>
            ${task.completion > 0 && task.completion < 100 ? `
                <div class="task-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${task.completion}%"></div>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}

function renderAnalytics() {
    const weekStats = getWeekStats();
    const catStats = getCategoryStats();
    
    // Average completion
    const avgWeek = weekStats.reduce((sum, s) => sum + s.completion, 0) / 7;
    document.getElementById('avgCompletion').textContent = `${Math.round(avgWeek)}%`;
    
    // Total tasks
    const totalTasks = weekStats.reduce((sum, s) => sum + s.tasks, 0);
    document.getElementById('totalTasks').textContent = totalTasks;
    
    // Category stats
    const catStatsEl = document.getElementById('categoryStats');
    catStatsEl.innerHTML = Object.entries(CATEGORIES).map(([key, cat]) => {
        const data = catStats[key];
        const avg = data.count > 0 ? Math.round(data.totalCompletion / data.count) : 0;
        return `
            <div class="category-stat-item">
                <span class="category-stat-label">
                    <span class="category-dot ${key}"></span>
                    ${cat.label}
                </span>
                <span class="category-stat-value">${avg}%</span>
            </div>
        `;
    }).join('');

    // Render chart
    renderWeekChart(weekStats);
}

function renderWeekChart(stats) {
    const canvas = document.getElementById('weekChart');
    const ctx = canvas.getContext('2d');
    
    // Получаем реальный размер canvas на экране
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    // Устанавливаем размер canvas с учетом плотности пикселей
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    // Масштабируем контекст
    ctx.scale(dpr, dpr);
    
    // Используем размеры из CSS
    const width = rect.width;
    const height = rect.height;
    
    ctx.clearRect(0, 0, width, height);
    
    const paddingTop = 30;
    const paddingBottom = 35;
    const paddingSide = 30;
    const chartWidth = width - paddingSide * 2;
    const chartHeight = height - paddingTop - paddingBottom;
    
    const barCount = 7;
    const gap = 16;
    const barWidth = (chartWidth - gap * (barCount - 1)) / barCount;

    stats.forEach((stat, i) => {
        const barHeight = (stat.completion / 100) * chartHeight;
        const x = paddingSide + i * (barWidth + gap);
        const y = paddingTop + chartHeight - barHeight;

        // Gradient
        const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
        if (stat.completion >= 80) {
            gradient.addColorStop(0, '#4ade80');
            gradient.addColorStop(1, '#22c55e');
        } else if (stat.completion >= 50) {
            gradient.addColorStop(0, '#fb923c');
            gradient.addColorStop(1, '#f97316');
        } else {
            gradient.addColorStop(0, '#f87171');
            gradient.addColorStop(1, '#ef4444');
        }
        
        // Draw bar with rounded top
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, [6, 6, 0, 0]);
        ctx.fillStyle = gradient;
        ctx.fill();
        
// Day label
        ctx.fillStyle = '#9090a0';
        ctx.font = '13px DM Sans, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(stat.date.getDate(), x + barWidth / 2, height - paddingBottom + 20);
        
        // Percentage label
        if (stat.completion > 0) {
            ctx.fillStyle = '#f0f0f5';
            ctx.font = '13px DM Sans, sans-serif';
            ctx.fillText(`${stat.completion}%`, x + barWidth / 2, y - 8);
        }
    });
}

function renderCalendar() {
    const month = new Date(APP.currentDate);
    document.getElementById('calendarMonthTitle').textContent = 
        `${MONTHS[month.getMonth()]} ${month.getFullYear()}`;
    
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const startingDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    
    const container = document.getElementById('calendarDays');
    let html = '';
    
    // Empty cells
    for (let i = 0; i < startingDay; i++) {
        html += '<div class="calendar-day empty"></div>';
    }
    
    // Days
    const today = new Date();
    for (let day = 1; day <= lastDay.getDate(); day++) {
        const date = new Date(month.getFullYear(), month.getMonth(), day);
        const stats = calculateDayStats(date);

        let classes = 'calendar-day';
        if (date.toDateString() === today.toDateString()) classes += ' today';
        if (date.toDateString() === APP.currentDate.toDateString()) classes += ' selected';
        
        if (stats.avgCompletion >= 80) classes += ' completed-high';
        else if (stats.avgCompletion >= 50) classes += ' completed-medium';
        else if (stats.avgCompletion > 0) classes += ' completed-low';
        
        html += `<div class="${classes}" data-date="${getDateKey(date)}">${day}</div>`;
    }
    
    container.innerHTML = html;
}

// ========================================
// EVENT HANDLERS
// ========================================

function initEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            APP.currentView = item.dataset.view;
            renderCurrentView();
        });
    });
    
    // Week navigation
    document.getElementById('prevWeek').addEventListener('click', () => {
        APP.currentDate.setDate(APP.currentDate.getDate() - 7);
        renderAll();
    });
    
    document.getElementById('nextWeek').addEventListener('click', () => {
        APP.currentDate.setDate(APP.currentDate.getDate() + 7);
        renderAll();
    });
    
    document.getElementById('todayBtn').addEventListener('click', () => {
        APP.currentDate = new Date();
        renderAll();
    });
    
    // Month navigation (calendar view)
    document.getElementById('prevMonth').addEventListener('click', () => {
        APP.currentDate.setMonth(APP.currentDate.getMonth() - 1);
        renderAll();
    });
    
    document.getElementById('nextMonth').addEventListener('click', () => {
        APP.currentDate.setMonth(APP.currentDate.getMonth() + 1);
        renderAll();
    });
    
    // Week calendar day click
    document.getElementById('weekCalendar').addEventListener('click', (e) => {
        const dayCard = e.target.closest('.day-card');
        if (dayCard) {
            const [year, month, day] = dayCard.dataset.date.split('-');
            APP.currentDate = new Date(year, month - 1, day);
            renderAll();
        }
    });
    
    // Calendar day click
    document.getElementById('calendarDays').addEventListener('click', (e) => {
        const dayEl = e.target.closest('.calendar-day:not(.empty)');
        if (dayEl) {
            const [year, month, day] = dayEl.dataset.date.split('-');
            APP.currentDate = new Date(year, month - 1, day);
            APP.currentView = 'overview';
            document.querySelectorAll('.nav-item').forEach(i => {
                i.classList.toggle('active', i.dataset.view === 'overview');
            });
            renderAll();
        }
    });
    
    // Task card click
    document.getElementById('columnsContainer').addEventListener('click', (e) => {
        const taskCard = e.target.closest('.task-card');
        const addBtn = e.target.closest('.add-task-btn');
        
        if (addBtn) {
            const category = addBtn.dataset.category;
            openTaskModal();
            // Pre-select category
            setTimeout(() => {
                document.querySelectorAll('.cat-btn').forEach(btn => {
                    btn.classList.toggle('selected', btn.dataset.type === category);
                });
            }, 50);
        } else if (taskCard) {
            openDetailPanel(taskCard.dataset.taskId);
        }
    });
    
    // Sidebar categories filter
    const categoriesList = document.querySelector('.categories-list');
    if (categoriesList) {
        categoriesList.addEventListener('click', (e) => {
            const item = e.target.closest('.category-item');
            if (!item) return;
            
            const category = item.dataset.category;
            APP.selectedCategory = APP.selectedCategory === category ? null : category;
            
            // Switch to overview to show filtered tasks
            APP.currentView = 'overview';
            document.querySelectorAll('.nav-item').forEach(i => {
                i.classList.toggle('active', i.dataset.view === 'overview');
            });
            
            renderAll();
        });
    }
    
    // Task modal
    document.getElementById('closeModal').addEventListener('click', closeTaskModal);
    document.getElementById('cancelTask').addEventListener('click', closeTaskModal);
    document.getElementById('saveTask').addEventListener('click', saveTaskFromModal);
    
    document.getElementById('taskModal').addEventListener('click', (e) => {
        if (e.target.id === 'taskModal') closeTaskModal();
    });

    // Goals
    document.getElementById('addGoalBtn').addEventListener('click', () => openGoalModal());
    document.getElementById('closeGoalModal').addEventListener('click', closeGoalModal);
    document.getElementById('cancelGoal').addEventListener('click', closeGoalModal);
    document.getElementById('saveGoal').addEventListener('click', saveGoalFromModal);
    document.getElementById('goalModal').addEventListener('click', (e) => {
        if (e.target.id === 'goalModal') closeGoalModal();
    });
    document.getElementById('goalName').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            saveGoalFromModal();
        }
    });
    document.getElementById('goalsList').addEventListener('click', (e) => {
        const card = e.target.closest('.goal-card');
        if (!card) return;
        const goalId = card.dataset.goalId;
        
        if (e.target.closest('.goal-edit')) {
            openGoalModal(goalId);
        } else if (e.target.closest('.goal-delete')) {
            showConfirm('Удалить цель?', 'Задачи останутся без привязки.', () => {
                deleteGoal(goalId);
                renderAll();
                renderGoals();
                populateGoalSelect();
            });
        } else if (e.target.closest('.goal-toggle')) {
            toggleGoalStatus(goalId);
            renderGoals();
        }
    });
    
    // Category buttons
    document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            hideTaskFormError();
        });
    });

    // Priority buttons
    document.querySelectorAll('.priority-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.priority-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    // Task name input
    document.getElementById('taskName').addEventListener('input', hideTaskFormError);
    
    // Detail panel
    document.getElementById('closeDetail').addEventListener('click', closeDetailPanel);
    
    document.getElementById('detailCompletion').addEventListener('input', (e) => {
        const value = e.target.value;
        document.getElementById('completionValue').textContent = `${value}%`;
        if (APP.selectedTaskId) {
            updateTask(APP.selectedTaskId, { completion: parseInt(value) });
            renderOverview();
        }
    });
    
    document.getElementById('markDoneBtn').addEventListener('click', () => {
        if (APP.selectedTaskId) {
            updateTask(APP.selectedTaskId, { completion: 100 });
            document.getElementById('detailCompletion').value = 100;
            document.getElementById('completionValue').textContent = '100%';
            renderOverview();
        }
    });
    
    document.getElementById('duplicateBtn').addEventListener('click', () => {
        if (APP.selectedTaskId) {
            duplicateTask(APP.selectedTaskId);
            closeDetailPanel();
            renderAll();
        }
    });
    
    document.getElementById('deleteTaskBtn').addEventListener('click', () => {
        if (APP.selectedTaskId) {
            showConfirm('Удалить задачу?', 'Это действие нельзя отменить.', () => {
                deleteTask(APP.selectedTaskId);
                closeDetailPanel();
                renderAll();
            });
        }
    });
    
    // Checklist
    document.getElementById('taskChecklist').addEventListener('click', (e) => {
        // Проверяем, нажали ли на кнопку удаления
        const deleteBtn = e.target.closest('.checklist-delete');
        if (deleteBtn && APP.selectedTaskId) {
            e.stopPropagation();
            const itemId = deleteBtn.dataset.deleteId;
            const task = deleteChecklistItem(APP.selectedTaskId, itemId);
            if (task) {
                openDetailPanel(APP.selectedTaskId);
                renderOverview();
            }
            return;
        }
        
        // Иначе переключаем состояние чекбокса
        const item = e.target.closest('.checklist-item');
        if (item && APP.selectedTaskId) {
            const task = toggleChecklistItem(APP.selectedTaskId, item.dataset.itemId);
            if (task) {
                openDetailPanel(APP.selectedTaskId);
                renderOverview();
            }
        }
    });
    
    document.getElementById('addChecklistItem').addEventListener('click', () => {
        if (APP.selectedTaskId) {
            document.getElementById('checklistItemText').value = '';
            document.getElementById('checklistModal').classList.add('active');
            document.getElementById('checklistItemText').focus();
        }
    });
    
    // Модальное окно чеклиста
    document.getElementById('closeChecklistModal').addEventListener('click', () => {
        document.getElementById('checklistModal').classList.remove('active');
    });
    
    document.getElementById('cancelChecklistItem').addEventListener('click', () => {
        document.getElementById('checklistModal').classList.remove('active');
    });
    
    document.getElementById('saveChecklistItem').addEventListener('click', () => {
        const text = document.getElementById('checklistItemText').value.trim();
        if (text && APP.selectedTaskId) {
            addChecklistItem(APP.selectedTaskId, text);
            document.getElementById('checklistModal').classList.remove('active');
            openDetailPanel(APP.selectedTaskId);
            renderOverview();
        }
    });
    
    document.getElementById('checklistModal').addEventListener('click', (e) => {
        if (e.target.id === 'checklistModal') {
            document.getElementById('checklistModal').classList.remove('active');
        }
    });
    
    // Enter для сохранения пункта чеклиста
    document.getElementById('checklistItemText').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            document.getElementById('saveChecklistItem').click();
        }
    });
    
    // Export/Import
    document.getElementById('exportBtn').addEventListener('click', exportData);
    document.getElementById('importBtn').addEventListener('click', () => {
        document.getElementById('importFile').click();
    });
    document.getElementById('importFile').addEventListener('change', (e) => {
        if (e.target.files[0]) {
            importData(e.target.files[0]);
            e.target.value = '';
        }
    });
    
    // Settings
    document.getElementById('settingsBtn').addEventListener('click', () => {
        document.getElementById('settingsModal').classList.add('active');
    });
    document.getElementById('closeSettings').addEventListener('click', () => {
        document.getElementById('settingsModal').classList.remove('active');
    });
    document.getElementById('settingsModal').addEventListener('click', (e) => {
        if (e.target.id === 'settingsModal') {
            document.getElementById('settingsModal').classList.remove('active');
        }
    });
    document.getElementById('clearDataBtn').addEventListener('click', clearAllData);

    // Confirm modal
    document.getElementById('closeConfirm').addEventListener('click', hideConfirm);
    document.getElementById('confirmCancel').addEventListener('click', hideConfirm);
    document.getElementById('confirmOk').addEventListener('click', () => {
        if (confirmCallback) confirmCallback();
        hideConfirm();
    });
    document.getElementById('confirmModal').addEventListener('click', (e) => {
        if (e.target.id === 'confirmModal') hideConfirm();
    });

    // Alert modal
    document.getElementById('closeAlert').addEventListener('click', hideAlert);
    document.getElementById('alertOk').addEventListener('click', hideAlert);
    document.getElementById('alertModal').addEventListener('click', (e) => {
        if (e.target.id === 'alertModal') hideAlert();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeTaskModal();
            closeDetailPanel();
            hideConfirm();
            hideAlert();
            document.getElementById('settingsModal').classList.remove('active');
            document.getElementById('checklistModal').classList.remove('active');
            closeGoalModal();
        }
        
        // Ctrl/Cmd + N for new task
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            openTaskModal();
        }
    });
}

// ========================================
// INITIALIZATION
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initEventListeners();
    renderAll();
    
    // Перерисовка графика при изменении размера окна
    window.addEventListener('resize', () => {
        if (APP.currentView === 'analytics') {
            renderAnalytics();
        }
    });
});
