// ===== EXPENSE TRACKER APPLICATION =====

// ===== DOCUMENT READY =====
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// ===== INITIALIZATION =====
function initializeApp() {
    setupTabNavigation();
    setupExpenseForm();
    setupViewExpenses();
    setupEditModal();
    setupAnalytics();
    updateDashboard();
    setTodayDate();
    updateDataInfo();
}

// Set today's date as default
function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('expenseDate').value = today;
}

// ===== TAB NAVIGATION =====
function setupTabNavigation() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            
            // Remove active class from all buttons and contents
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Add active class to clicked button and corresponding content
            this.classList.add('active');
            document.getElementById(tabName).classList.add('active');
            
            // Update content based on tab
            if (tabName === 'dashboard') {
                updateDashboard();
            } else if (tabName === 'view-expenses') {
                displayExpenses();
            } else if (tabName === 'analytics') {
                updateAnalytics();
            }
        });
    });
}

// ===== DASHBOARD =====
function updateDashboard() {
    const stats = expenseDB.getStatistics();
    const monthExpenses = expenseDB.getMonthSpending();

    // Update stat cards
    document.getElementById('totalSpent').textContent = `₹${stats.monthSpent.toFixed(2)}`;
    document.getElementById('totalCount').textContent = stats.monthExpenses;
    document.getElementById('avgExpense').textContent = `₹${stats.averageExpense.toFixed(2)}`;
    document.getElementById('highestExpense').textContent = `₹${stats.highestExpense.toFixed(2)}`;

    // Update category breakdown
    updateCategoryStats(stats.categoryBreakdown);

    // Update recent expenses
    updateRecentExpenses(monthExpenses);
}

function updateCategoryStats(categoryBreakdown) {
    const container = document.getElementById('categoryStats');
    container.innerHTML = '';

    if (Object.keys(categoryBreakdown).length === 0) {
        container.innerHTML = '<p class="no-data">No expenses recorded yet</p>';
        return;
    }

    Object.entries(categoryBreakdown).forEach(([category, data]) => {
        const percentage = (data.total / expenseDB.getMonthSpending().reduce((sum, e) => sum + e.amount, 0) * 100) || 0;
        const categoryItem = document.createElement('div');
        categoryItem.className = 'category-item';
        categoryItem.innerHTML = `
            <div class="category-info">
                <span class="category-name">${category}</span>
                <span class="category-count">${data.count} transaction${data.count !== 1 ? 's' : ''}</span>
            </div>
            <div class="category-amount">₹${data.total.toFixed(2)}</div>
            <div class="category-progress">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${Math.min(percentage, 100)}%"></div>
                </div>
                <span class="progress-text">${percentage.toFixed(1)}%</span>
            </div>
        `;
        container.appendChild(categoryItem);
    });
}

function updateRecentExpenses(expenses) {
    const container = document.getElementById('recentList');
    container.innerHTML = '';

    if (expenses.length === 0) {
        container.innerHTML = '<p class="no-data">No recent expenses</p>';
        return;
    }

    // Sort by date descending and get last 5
    const recent = expenses.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

    recent.forEach(expense => {
        const item = document.createElement('div');
        item.className = 'expense-item-mini';
        item.innerHTML = `
            <div class="expense-info">
                <div class="expense-category">${expense.category}</div>
                <div class="expense-description">${expense.description || 'No description'}</div>
            </div>
            <div class="expense-amount">₹${expense.amount.toFixed(2)}</div>
            <div class="expense-date">${new Date(expense.date).toLocaleDateString()}</div>
        `;
        container.appendChild(item);
    });
}

// ===== EXPENSE FORM =====
function setupExpenseForm() {
    const form = document.getElementById('expenseForm');
    form.addEventListener('submit', function(e) {
        e.preventDefault();

        const formData = {
            date: document.getElementById('expenseDate').value,
            category: document.getElementById('expenseCategory').value,
            amount: document.getElementById('expenseAmount').value,
            description: document.getElementById('expenseDescription').value,
            paymentMethod: document.getElementById('expensePaymentMethod').value
        };

        // Validate
        if (!formData.date || !formData.category || !formData.amount || !formData.paymentMethod) {
            showFormMessage('Please fill all required fields', 'error');
            return;
        }

        // Add to database
        expenseDB.addExpense(formData);
        showFormMessage('Expense added successfully!', 'success');
        
        // Reset form
        form.reset();
        setTodayDate();
        
        // Update dashboard
        updateDashboard();
        
        // Clear message after 3 seconds
        setTimeout(() => {
            document.getElementById('formMessage').classList.add('hidden');
        }, 3000);
    });
}

function showFormMessage(message, type) {
    const messageDiv = document.getElementById('formMessage');
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageDiv.classList.remove('hidden');
}

// ===== VIEW EXPENSES =====
function setupViewExpenses() {
    const filterCategory = document.getElementById('filterCategory');
    const filterSort = document.getElementById('filterSort');
    const exportBtn = document.getElementById('exportBtn');
    const deleteAllBtn = document.getElementById('deleteAllBtn');

    filterCategory.addEventListener('change', displayExpenses);
    filterSort.addEventListener('change', displayExpenses);
    
    exportBtn.addEventListener('click', exportExpenses);
    deleteAllBtn.addEventListener('click', clearAllExpenses);
}

function displayExpenses() {
    const container = document.getElementById('expensesList');
    const category = document.getElementById('filterCategory').value;
    const sort = document.getElementById('filterSort').value;

    let expenses = category ? expenseDB.getExpensesByCategory(category) : expenseDB.getAllExpenses();

    // Sort
    expenses = sortExpenses(expenses, sort);

    container.innerHTML = '';

    if (expenses.length === 0) {
        container.innerHTML = '<p class="no-data">No expenses found</p>';
        return;
    }

    const table = document.createElement('table');
    table.className = 'expenses-table';
    table.innerHTML = `
        <thead>
            <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Payment Method</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
        </tbody>
    `;

    const tbody = table.querySelector('tbody');
    expenses.forEach(expense => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${new Date(expense.date).toLocaleDateString()}</td>
            <td><span class="category-badge">${expense.category}</span></td>
            <td>${expense.description || '-'}</td>
            <td class="amount">₹${expense.amount.toFixed(2)}</td>
            <td>${expense.paymentMethod}</td>
            <td class="actions">
                <button class="btn-icon" onclick="openEditModal(${expense.id})" title="Edit">✏️</button>
                <button class="btn-icon danger" onclick="deleteExpense(${expense.id})" title="Delete">🗑️</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    container.appendChild(table);
}

function sortExpenses(expenses, sortType) {
    switch(sortType) {
        case 'newest':
            return expenses.sort((a, b) => new Date(b.date) - new Date(a.date));
        case 'oldest':
            return expenses.sort((a, b) => new Date(a.date) - new Date(b.date));
        case 'highest':
            return expenses.sort((a, b) => b.amount - a.amount);
        case 'lowest':
            return expenses.sort((a, b) => a.amount - b.amount);
        default:
            return expenses;
    }
}

function deleteExpense(id) {
    if (confirm('Are you sure you want to delete this expense?')) {
        expenseDB.deleteExpense(id);
        displayExpenses();
        updateDashboard();
        showNotification('Expense deleted successfully', 'success');
    }
}

function exportExpenses() {
    const csv = expenseDB.exportToCSV();
    
    if (!csv) {
        showNotification('No expenses to export', 'error');
        return;
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenses_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    showNotification('Expenses exported successfully', 'success');
}

function clearAllExpenses() {
    if (confirm('Are you sure you want to delete ALL expenses? This cannot be undone.')) {
        expenseDB.deleteAllExpenses();
        displayExpenses();
        updateDashboard();
        showNotification('All expenses cleared', 'success');
    }
}

// ===== EDIT MODAL =====
function setupEditModal() {
    const modal = document.getElementById('editModal');
    const closeBtn = document.querySelector('.close');
    const form = document.getElementById('editForm');

    closeBtn.addEventListener('click', closeEditModal);
    
    window.addEventListener('click', function(event) {
        if (event.target === modal) {
            closeEditModal();
        }
    });

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const id = document.getElementById('editId').value;
        const updatedExpense = {
            date: document.getElementById('editDate').value,
            category: document.getElementById('editCategory').value,
            amount: parseFloat(document.getElementById('editAmount').value),
            description: document.getElementById('editDescription').value,
            paymentMethod: document.getElementById('editPaymentMethod').value
        };

        expenseDB.updateExpense(id, updatedExpense);
        closeEditModal();
        displayExpenses();
        updateDashboard();
        showNotification('Expense updated successfully', 'success');
    });
}

function openEditModal(id) {
    const expense = expenseDB.getExpenseById(id);
    
    if (!expense) return;

    document.getElementById('editId').value = id;
    document.getElementById('editDate').value = expense.date;
    document.getElementById('editCategory').value = expense.category;
    document.getElementById('editAmount').value = expense.amount;
    document.getElementById('editDescription').value = expense.description;
    document.getElementById('editPaymentMethod').value = expense.paymentMethod;

    document.getElementById('editModal').classList.remove('hidden');
}

function closeEditModal() {
    document.getElementById('editModal').classList.add('hidden');
}

// ===== ANALYTICS =====
function setupAnalytics() {
    // Will be called on tab click
}

function updateAnalytics() {
    const stats = expenseDB.getStatistics();
    
    // Category chart
    updateCategoryChart(stats.categoryBreakdown);
    
    // Payment method chart
    updatePaymentChart(stats.methodBreakdown);
    
    // Monthly summary
    updateMonthlySummary(stats.monthlyBreakdown);
    
    // Spending trends
    updateSpendingTrends(stats.monthlyBreakdown);
}

function updateCategoryChart(categoryBreakdown) {
    const container = document.getElementById('categoryChart');
    container.innerHTML = '';

    if (Object.keys(categoryBreakdown).length === 0) {
        container.innerHTML = '<p class="no-data">No data to display</p>';
        return;
    }

    Object.entries(categoryBreakdown)
        .sort((a, b) => b[1].total - a[1].total)
        .forEach(([category, data]) => {
            const item = document.createElement('div');
            item.className = 'chart-item';
            item.innerHTML = `
                <div class="chart-label">${category}</div>
                <div class="chart-bar">
                    <div class="chart-value">₹${data.total.toFixed(2)}</div>
                </div>
            `;
            container.appendChild(item);
        });
}

function updatePaymentChart(methodBreakdown) {
    const container = document.getElementById('paymentChart');
    container.innerHTML = '';

    if (Object.keys(methodBreakdown).length === 0) {
        container.innerHTML = '<p class="no-data">No data to display</p>';
        return;
    }

    Object.entries(methodBreakdown)
        .sort((a, b) => b[1].total - a[1].total)
        .forEach(([method, data]) => {
            const item = document.createElement('div');
            item.className = 'chart-item';
            item.innerHTML = `
                <div class="chart-label">${method}</div>
                <div class="chart-bar">
                    <div class="chart-value">₹${data.total.toFixed(2)} (${data.count})</div>
                </div>
            `;
            container.appendChild(item);
        });
}

function updateMonthlySummary(monthlyBreakdown) {
    const container = document.getElementById('monthlySummary');
    container.innerHTML = '';

    if (Object.keys(monthlyBreakdown).length === 0) {
        container.innerHTML = '<p class="no-data">No data to display</p>';
        return;
    }

    const summary = document.createElement('div');
    summary.className = 'summary-grid';

    Object.entries(monthlyBreakdown)
        .sort()
        .reverse()
        .forEach(([month, data]) => {
            const item = document.createElement('div');
            item.className = 'summary-item';
            const [year, monthNum] = month.split('-');
            const monthName = new Date(year, monthNum - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
            
            item.innerHTML = `
                <div class="summary-month">${monthName}</div>
                <div class="summary-amount">₹${data.total.toFixed(2)}</div>
                <div class="summary-count">${data.count} transaction${data.count !== 1 ? 's' : ''}</div>
            `;
            summary.appendChild(item);
        });

    container.appendChild(summary);
}

function updateSpendingTrends(monthlyBreakdown) {
    const container = document.getElementById('spendingTrends');
    container.innerHTML = '';

    if (Object.keys(monthlyBreakdown).length === 0) {
        container.innerHTML = '<p class="no-data">No data to display</p>';
        return;
    }

    const sortedMonths = Object.entries(monthlyBreakdown).sort();
    const maxAmount = Math.max(...sortedMonths.map(m => m[1].total));

    const trend = document.createElement('div');
    trend.className = 'trend-chart';

    sortedMonths.forEach(([month, data]) => {
        const [year, monthNum] = month.split('-');
        const monthName = new Date(year, monthNum - 1).toLocaleDateString('en-US', { month: 'short' });
        const percentage = (data.total / maxAmount) * 100;

        const item = document.createElement('div');
        item.className = 'trend-item';
        item.innerHTML = `
            <div class="trend-label">${monthName}</div>
            <div class="trend-bar-container">
                <div class="trend-bar" style="height: ${percentage}%"></div>
            </div>
            <div class="trend-value">₹${data.total.toFixed(0)}</div>
        `;
        trend.appendChild(item);
    });

    container.appendChild(trend);
}

// ===== UTILITIES =====
function showNotification(message, type = 'info') {
    const notif = document.createElement('div');
    notif.className = `message ${type}`;
    notif.textContent = message;
    notif.style.position = 'fixed';
    notif.style.top = '20px';
    notif.style.right = '20px';
    notif.style.zIndex = '10000';
    
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.remove();
    }, 3000);
}

function updateDataInfo() {
    const info = expenseDB.getDatabaseSizeInfo();
    const infoDiv = document.getElementById('dataInfo');
    infoDiv.textContent = `Total Expenses: ${info.totalExpenses} | Database Size: ${info.storageUsed}`;
}

// Update data info when changing tabs
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('tab-btn')) {
        setTimeout(updateDataInfo, 100);
    }
});

// ===== KEYBOARD SHORTCUTS =====
document.addEventListener('keydown', function(e) {
    // Alt+D for Dashboard
    if (e.altKey && e.key === 'd') {
        e.preventDefault();
        document.querySelector('[data-tab="dashboard"]').click();
    }
    // Alt+A for Add Expense
    if (e.altKey && e.key === 'a') {
        e.preventDefault();
        document.querySelector('[data-tab="add-expense"]').click();
    }
    // Alt+V for View Expenses
    if (e.altKey && e.key === 'v') {
        e.preventDefault();
        document.querySelector('[data-tab="view-expenses"]').click();
    }
    // Alt+N for Analytics
    if (e.altKey && e.key === 'n') {
        e.preventDefault();
        document.querySelector('[data-tab="analytics"]').click();
    }
});

// ===== MENU TOGGLE (Mobile Navigation) =====
function setupMenuToggle() {
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenus = document.querySelectorAll('nav ul');

    if (menuToggle) {
        menuToggle.addEventListener('click', function() {
            navMenus.forEach(menu => {
                menu.classList.toggle('hidden');
            });
            menuToggle.textContent = menuToggle.textContent === '☰' ? '✕' : '☰';
        });
    }

    // Close menu when a link is clicked
    document.querySelectorAll('nav ul li a').forEach(link => {
        link.addEventListener('click', function() {
            navMenus.forEach(menu => {
                menu.classList.add('hidden');
            });
            if (menuToggle) {
                menuToggle.textContent = '☰';
            }
        });
    });
}

// ===== FORM VALIDATION =====
function setupFormValidation() {
    const forms = document.querySelectorAll('form');

    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!validateForm(this)) {
                e.preventDefault();
                showFormError(this, 'Please fill out all required fields correctly.');
            } else {
                // Show success message
                showFormSuccess(this, 'Form submitted successfully!');
                // Optionally reset form
                // this.reset();
            }
        });

        // Real-time validation
        const inputs = form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.addEventListener('blur', function() {
                validateField(this);
            });

            input.addEventListener('input', function() {
                if (this.classList.contains('invalid')) {
                    validateField(this);
                }
            });
        });
    });
}

function validateForm(form) {
    const inputs = form.querySelectorAll('input, textarea, select');
    let isValid = true;

    inputs.forEach(input => {
        if (!validateField(input)) {
            isValid = false;
        }
    });

    return isValid;
}

function validateField(field) {
    const value = field.value.trim();
    const type = field.type;
    const name = field.name;
    let isValid = true;

    // Check if field is required and empty
    if (field.hasAttribute('required') && value === '') {
        isValid = false;
    }

    // Email validation
    if (type === 'email' && value !== '') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        isValid = emailRegex.test(value);
    }

    // Phone validation (basic)
    if (type === 'tel' && value !== '') {
        const phoneRegex = /^[\d\s\-\+\(\)]{7,}$/;
        isValid = phoneRegex.test(value);
    }

    // Number validation
    if (type === 'number' && value !== '') {
        isValid = !isNaN(value) && value !== '';
    }

    // Min length validation
    if (field.hasAttribute('minlength') && value !== '') {
        const minLength = parseInt(field.getAttribute('minlength'));
        isValid = value.length >= minLength;
    }

    // Update field styling
    if (isValid) {
        field.classList.remove('invalid');
        field.classList.add('valid');
    } else {
        field.classList.remove('valid');
        field.classList.add('invalid');
    }

    return isValid;
}

function showFormError(form, message) {
    removeMessages(form);
    const errorDiv = createMessage(message, 'error');
    form.insertBefore(errorDiv, form.firstChild);
}

function showFormSuccess(form, message) {
    removeMessages(form);
    const successDiv = createMessage(message, 'success');
    form.insertBefore(successDiv, form.firstChild);
    
    setTimeout(() => {
        successDiv.remove();
    }, 3000);
}

function createMessage(text, type) {
    const div = document.createElement('div');
    div.className = `message ${type}`;
    div.textContent = text;
    div.role = 'alert';
    return div;
}

function removeMessages(form) {
    form.querySelectorAll('.message').forEach(msg => msg.remove());
}

// ===== SMOOTH SCROLL =====
function setupSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href !== '#' && href !== '') {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
        });
    });
}

// ===== ANIMATIONS =====
function setupAnimations() {
    if (prefersReducedMotion) {
        return; // Skip animations if user prefers reduced motion
    }

    // Animate elements on scroll
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-slide');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    // Observe card and content elements
    document.querySelectorAll('.card, .content, .division > div').forEach(el => {
        el.style.opacity = '0';
        observer.observe(el);
    });
}

// ===== ACCESSIBILITY =====
function setupAccessibility() {
    // Add focus visible styles for keyboard navigation
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Tab') {
            document.body.classList.add('keyboard-nav');
        }
    });

    document.addEventListener('mousedown', function() {
        document.body.classList.remove('keyboard-nav');
    });

    // Enhance keyboard navigation
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            // Close any open modals or menus
            const navMenus = document.querySelectorAll('nav ul');
            navMenus.forEach(menu => {
                menu.classList.add('hidden');
            });
        }
    });
}

// ===== USER PREFERENCES =====
function loadUserPreferences() {
    const preferences = getPreferences();
    applyPreferences(preferences);
}

function getPreferences() {
    const stored = localStorage.getItem('userPreferences');
    return stored ? JSON.parse(stored) : {};
}

function savePreferences(preferences) {
    localStorage.setItem('userPreferences', JSON.stringify(preferences));
}

function applyPreferences(preferences) {
    // Apply any saved preferences
    if (preferences.theme === 'dark') {
        // enableDarkMode();
    }
}

// ===== UTILITY FUNCTIONS =====

/**
 * Format date to readable string
 */
function formatDate(date) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(date).toLocaleDateString('en-US', options);
}

/**
 * Debounce function for optimized event handling
 */
function debounce(func, delay) {
    let timeoutId;
    return function(...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func(...args), delay);
    };
}

/**
 * Show notification message
 */
function showNotification(message, type = 'info', duration = 3000) {
    const notif = createMessage(message, type);
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.remove();
    }, duration);
}

/**
 * Get query parameter from URL
 */
function getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}

/**
 * Check if element is in viewport
 */
function isInViewport(element) {
    const rect = element.getBoundingClientRect();
    return (
        rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
}

/**
 * Toggle class on element
 */
function toggleClass(element, className) {
    element.classList.toggle(className);
}

/**
 * Add multiple classes to element
 */
function addClasses(element, ...classes) {
    element.classList.add(...classes);
}

/**
 * Remove multiple classes from element
 */
function removeClasses(element, ...classes) {
    element.classList.remove(...classes);
}

/**
 * Create a DOM element with attributes
 */
function createElement(tag, attributes = {}, content = '') {
    const element = document.createElement(tag);
    
    Object.keys(attributes).forEach(key => {
        if (key === 'class') {
            element.className = attributes[key];
        } else if (key === 'style') {
            Object.assign(element.style, attributes[key]);
        } else {
            element.setAttribute(key, attributes[key]);
        }
    });
    
    if (content) {
        element.textContent = content;
    }
    
    return element;
}

/**
 * Fetch and cache data
 */
async function fetchData(url, options = {}) {
    try {
        const response = await fetch(url, options);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Fetch error:', error);
        showNotification('Error loading data', 'error');
        return null;
    }
}

// ===== EXPORT FOR TESTING =====
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        validateField,
        validateForm,
        formatDate,
        debounce,
        isInViewport,
        createElement
    };
}
