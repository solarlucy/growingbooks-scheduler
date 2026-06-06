/* GrowingBooks Scheduler - Javascript Application Logic */

document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------
    // State Variables
    // -------------------------------------------------------------
    let todos = JSON.parse(localStorage.getItem('todos')) || [];
    let memos = JSON.parse(localStorage.getItem('memos')) || [];
    let currentFilter = 'all';
    let memoSelectedColor = 'default';

    // -------------------------------------------------------------
    // DOM Elements Reference
    // -------------------------------------------------------------
    // Theme
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    
    // Date Display
    const dateDisplay = document.getElementById('current-date-display');
    
    // To-do Elements
    const todoForm = document.getElementById('todo-form');
    const todoInput = document.getElementById('todo-input');
    const todoDueDate = document.getElementById('todo-due-date');
    const todoPriority = document.getElementById('todo-priority');
    const todoList = document.getElementById('todo-list');
    const todoEmptyState = document.getElementById('todo-empty-state');
    const todoCountBadge = document.getElementById('todo-count-badge');
    const filterBtns = document.querySelectorAll('.filter-btn');

    // Memo Elements
    const memoForm = document.getElementById('memo-form');
    const memoInputGroup = document.querySelector('.memo-input-group');
    const memoTitleInput = document.getElementById('memo-title-input');
    const memoContentInput = document.getElementById('memo-content-input');
    const memoCancelBtn = document.getElementById('memo-cancel-btn');
    const colorDots = document.querySelectorAll('.color-dot');
    const memoGrid = document.getElementById('memo-grid');
    const memoEmptyState = document.getElementById('memo-empty-state');
    const memoCountBadge = document.getElementById('memo-count-badge');
    const memoSearchInput = document.getElementById('memo-search-input');

    // -------------------------------------------------------------
    // Initialization
    // -------------------------------------------------------------
    initTheme();
    initDateDisplay();
    renderTodos();
    renderMemos();
    initMemoFormEvents();

    // -------------------------------------------------------------
    // Theme Logic (Light / Dark)
    // -------------------------------------------------------------
    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    });

    // -------------------------------------------------------------
    // Date Logic
    // -------------------------------------------------------------
    function initDateDisplay() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const date = String(now.getDate()).padStart(2, '0');
        const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
        const day = days[now.getDay()];
        dateDisplay.textContent = `${year}. ${month}. ${date}. ${day}`;
    }

    // -------------------------------------------------------------
    // To-Do Logic
    // -------------------------------------------------------------
    todoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = todoInput.value.trim();
        if (!text) return;

        const newTodo = {
            id: Date.now().toString(),
            text: text,
            dueDate: todoDueDate.value || null,
            priority: todoPriority.value,
            completed: false,
            createdAt: new Date().toISOString()
        };

        todos.push(newTodo);
        saveTodos();
        renderTodos();
        
        // Reset form inputs
        todoInput.value = '';
        todoDueDate.value = '';
        todoPriority.value = 'medium';
    });

    function saveTodos() {
        localStorage.setItem('todos', JSON.stringify(todos));
    }

    function renderTodos() {
        // Capture first positions of current children for FLIP animation
        const firstPositions = {};
        const currentItems = Array.from(todoList.children);
        currentItems.forEach(item => {
            const id = item.getAttribute('data-id');
            if (id) {
                firstPositions[id] = item.getBoundingClientRect();
            }
        });

        todoList.innerHTML = '';
        
        const filteredTodos = todos.filter(todo => {
            if (currentFilter === 'active') return !todo.completed;
            if (currentFilter === 'completed') return todo.completed;
            return true;
        });

        // Update active badge count
        const activeCount = todos.filter(todo => !todo.completed).length;
        todoCountBadge.textContent = activeCount;

        if (filteredTodos.length === 0) {
            todoEmptyState.style.display = 'flex';
        } else {
            todoEmptyState.style.display = 'none';

            // Sort: completed tasks to bottom, important first, high priority first, then sort by date
            filteredTodos.sort((a, b) => {
                if (a.completed !== b.completed) {
                    return a.completed ? 1 : -1;
                }
                if ((a.important || false) !== (b.important || false)) {
                    return a.important ? -1 : 1;
                }
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                if (priorityOrder[b.priority] !== priorityOrder[a.priority]) {
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                }
                if (a.dueDate && b.dueDate) {
                    return new Date(a.dueDate) - new Date(b.dueDate);
                }
                if (a.dueDate) return -1;
                if (b.dueDate) return 1;
                return new Date(b.createdAt) - new Date(a.createdAt);
            });

            filteredTodos.forEach(todo => {
                const li = document.createElement('li');
                li.className = `todo-item ${todo.completed ? 'completed' : ''} ${todo.important ? 'important' : ''}`;
                li.setAttribute('data-id', todo.id);

                // Build due date badge
                let dateBadgeHtml = '';
                if (todo.dueDate) {
                    const todayStr = new Date().toISOString().split('T')[0];
                    const isOverdue = todo.dueDate < todayStr && !todo.completed;
                    dateBadgeHtml = `
                        <span class="todo-date-badge ${isOverdue ? 'overdue' : ''}">
                            <i data-lucide="calendar"></i>
                            ${formatDate(todo.dueDate)}
                        </span>
                    `;
                }

                const priorityLabel = { low: '낮음', medium: '보통', high: '높음' };

                li.innerHTML = `
                    <div class="todo-checkbox-wrapper">
                        <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''} aria-label="할 일 완료 체크">
                    </div>
                    <div class="todo-item-content">
                        <span class="todo-text">${escapeHtml(todo.text)}</span>
                        <div class="todo-meta">
                            ${dateBadgeHtml}
                            <span class="priority-badge priority-${todo.priority}">${priorityLabel[todo.priority]}</span>
                        </div>
                    </div>
                    <div class="todo-actions">
                        <button class="todo-btn star-btn ${todo.important ? 'important' : ''}" aria-label="중요 표시">
                            <i data-lucide="star"></i>
                        </button>
                        <button class="todo-btn delete-btn" aria-label="할 일 삭제">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                `;

                // Checkbox toggle event listener
                const checkbox = li.querySelector('.todo-checkbox');
                checkbox.addEventListener('change', () => {
                    todo.completed = checkbox.checked;
                    saveTodos();
                    // Slight delay for checklist status visual effect before sorting
                    setTimeout(() => {
                        renderTodos();
                    }, 200);
                });

                // Star toggle event listener
                const starBtn = li.querySelector('.star-btn');
                starBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    todo.important = !todo.important;
                    saveTodos();
                    renderTodos();
                });

                // Delete action event listener with slide animation
                const deleteBtn = li.querySelector('.delete-btn');
                deleteBtn.addEventListener('click', () => {
                    li.classList.add('deleting');
                    li.addEventListener('animationend', () => {
                        todos = todos.filter(t => t.id !== todo.id);
                        saveTodos();
                        renderTodos();
                    });
                });

                todoList.appendChild(li);
            });

            // Apply FLIP animation for smooth transitions
            const newItems = Array.from(todoList.children);
            newItems.forEach(item => {
                const id = item.getAttribute('data-id');
                const firstRect = firstPositions[id];
                if (firstRect) {
                    const lastRect = item.getBoundingClientRect();
                    const deltaY = firstRect.top - lastRect.top;
                    if (deltaY !== 0) {
                        // Invert
                        item.style.transition = 'none';
                        item.style.transform = `translateY(${deltaY}px)`;
                        
                        // Play
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => {
                                item.style.transition = 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease';
                                item.style.transform = '';
                            });
                        });
                        
                        // Clean up transition inline style once it finishes
                        item.addEventListener('transitionend', function handler() {
                            item.style.transition = '';
                            item.style.transform = '';
                            item.removeEventListener('transitionend', handler);
                        });
                    }
                }
            });
        }
        
        lucide.createIcons();
    }

    // Filter Buttons binding
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-filter');
            renderTodos();
        });
    });

    // Helper: format YYYY-MM-DD to MM월 DD일
    function formatDate(dateString) {
        const parts = dateString.split('-');
        if (parts.length === 3) {
            return `${parseInt(parts[1])}월 ${parseInt(parts[2])}일`;
        }
        return dateString;
    }

    // Helper: HTML sanitization
    function escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    // -------------------------------------------------------------
    // Memo Logic
    // -------------------------------------------------------------
    function initMemoFormEvents() {
        // Auto-expand memo form when content textbox is focused
        memoContentInput.addEventListener('focus', () => {
            memoInputGroup.classList.add('expanded');
            adjustTextareaHeight();
        });

        // Textarea auto-height adjustment
        memoContentInput.addEventListener('input', adjustTextareaHeight);

        // Cancel memo form
        memoCancelBtn.addEventListener('click', () => {
            collapseMemoForm();
        });

        // Select memo colors
        colorDots.forEach(dot => {
            dot.addEventListener('click', () => {
                colorDots.forEach(d => d.classList.remove('active'));
                dot.classList.add('active');
                memoSelectedColor = dot.getAttribute('data-color');
            });
        });

        // Dynamic search input filter
        memoSearchInput.addEventListener('input', () => {
            renderMemos();
        });
    }

    function adjustTextareaHeight() {
        memoContentInput.style.height = 'auto';
        memoContentInput.style.height = (memoContentInput.scrollHeight) + 'px';
    }

    function collapseMemoForm() {
        memoForm.reset();
        memoInputGroup.classList.remove('expanded');
        memoContentInput.style.height = 'auto';
        
        // Reset selected color
        colorDots.forEach(d => d.classList.remove('active'));
        const defaultDot = document.querySelector('.color-dot[data-color="default"]');
        if (defaultDot) defaultDot.classList.add('active');
        memoSelectedColor = 'default';
    }

    memoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const content = memoContentInput.value.trim();
        if (!content) return;

        const title = memoTitleInput.value.trim();

        const newMemo = {
            id: Date.now().toString(),
            title: title || '',
            content: content,
            color: memoSelectedColor,
            pinned: false,
            createdAt: new Date().toISOString()
        };

        memos.push(newMemo);
        saveMemos();
        renderMemos();
        collapseMemoForm();
    });

    function saveMemos() {
        localStorage.setItem('memos', JSON.stringify(memos));
    }

    function renderMemos() {
        memoGrid.innerHTML = '';
        const query = memoSearchInput.value.trim().toLowerCase();

        const filteredMemos = memos.filter(memo => {
            const matchesTitle = memo.title.toLowerCase().includes(query);
            const matchesContent = memo.content.toLowerCase().includes(query);
            return matchesTitle || matchesContent;
        });

        memoCountBadge.textContent = filteredMemos.length;

        if (filteredMemos.length === 0) {
            memoEmptyState.style.display = 'flex';
        } else {
            memoEmptyState.style.display = 'none';

            // Sorting: pinned ones stay on top, then newest memo cards first
            filteredMemos.sort((a, b) => {
                if (a.pinned !== b.pinned) {
                    return a.pinned ? -1 : 1;
                }
                return new Date(b.createdAt) - new Date(a.createdAt);
            });

            filteredMemos.forEach(memo => {
                const card = document.createElement('div');
                card.className = `memo-card color-${memo.color}`;
                card.setAttribute('data-id', memo.id);

                const dateObj = new Date(memo.createdAt);
                const dateText = `${dateObj.getFullYear()}.${String(dateObj.getMonth() + 1).padStart(2, '0')}.${String(dateObj.getDate()).padStart(2, '0')}`;

                card.innerHTML = `
                    <div class="memo-card-top">
                        <div class="memo-card-header">
                            <span class="memo-card-title">${escapeHtml(memo.title) || '제목 없음'}</span>
                            <button class="memo-card-btn pin-btn ${memo.pinned ? 'pinned' : ''}" aria-label="메모 고정">
                                <i data-lucide="pin"></i>
                            </button>
                        </div>
                        <div class="memo-card-content">${escapeHtml(memo.content)}</div>
                    </div>
                    <div class="memo-card-footer">
                        <span class="memo-card-date">${dateText}</span>
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <span class="memo-color-badge" aria-hidden="true"></span>
                            <button class="memo-card-btn delete-btn" aria-label="메모 삭제" style="opacity: 0;">
                                <i data-lucide="trash-2"></i>
                            </button>
                        </div>
                    </div>
                `;

                // Handle hover opacity programmatically to sync with card borders cleanly
                card.addEventListener('mouseenter', () => {
                    const del = card.querySelector('.delete-btn');
                    if (del) del.style.opacity = '0.8';
                });
                card.addEventListener('mouseleave', () => {
                    const del = card.querySelector('.delete-btn');
                    if (del) del.style.opacity = '0';
                });

                // Pin click toggle
                const pinBtn = card.querySelector('.pin-btn');
                pinBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    memo.pinned = !memo.pinned;
                    saveMemos();
                    renderMemos();
                });

                // Delete click event with fade animation
                const deleteBtn = card.querySelector('.delete-btn');
                deleteBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    card.classList.add('deleting');
                    card.addEventListener('animationend', () => {
                        memos = memos.filter(m => m.id !== memo.id);
                        saveMemos();
                        renderMemos();
                    });
                });

                memoGrid.appendChild(card);
            });
        }
        
        lucide.createIcons();
    }
});
