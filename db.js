// ===== EXPENSE DATABASE USING LOCALSTORAGE =====
class ExpenseDatabase {
    constructor() {
        this.storageKey = 'personalFinanceTrackerDB';
        this.initializeDatabase();
    }

    // Initialize database
    initializeDatabase() {
        if (!localStorage.getItem(this.storageKey)) {
            localStorage.setItem(this.storageKey, JSON.stringify({
                expenses: [],
                lastId: 0,
                createdAt: new Date().toISOString()
            }));
        }
    }

    // Get all database
    getDatabase() {
        return JSON.parse(localStorage.getItem(this.storageKey));
    }

    // Save database
    saveDatabase(data) {
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    // Add new expense
    addExpense(expense) {
        const db = this.getDatabase();
        db.lastId += 1;
        
        const newExpense = {
            id: db.lastId,
            date: expense.date,
            category: expense.category,
            amount: parseFloat(expense.amount),
            description: expense.description,
            paymentMethod: expense.paymentMethod,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        db.expenses.push(newExpense);
        this.saveDatabase(db);
        return newExpense;
    }

    // Get all expenses
    getAllExpenses() {
        const db = this.getDatabase();
        return db.expenses || [];
    }

    // Get expenses by category
    getExpensesByCategory(category) {
        const db = this.getDatabase();
        if (!category) return db.expenses;
        return db.expenses.filter(expense => expense.category === category);
    }

    // Get expenses by date range
    getExpensesByDateRange(startDate, endDate) {
        const db = this.getDatabase();
        return db.expenses.filter(expense => {
            const expenseDate = new Date(expense.date);
            return expenseDate >= new Date(startDate) && expenseDate <= new Date(endDate);
        });
    }

    // Get expense by ID
    getExpenseById(id) {
        const db = this.getDatabase();
        return db.expenses.find(expense => expense.id === parseInt(id));
    }

    // Update expense
    updateExpense(id, updatedExpense) {
        const db = this.getDatabase();
        const index = db.expenses.findIndex(expense => expense.id === parseInt(id));
        
        if (index !== -1) {
            db.expenses[index] = {
                ...db.expenses[index],
                ...updatedExpense,
                id: db.expenses[index].id,
                createdAt: db.expenses[index].createdAt,
                updatedAt: new Date().toISOString()
            };
            this.saveDatabase(db);
            return db.expenses[index];
        }
        return null;
    }

    // Delete expense
    deleteExpense(id) {
        const db = this.getDatabase();
        const index = db.expenses.findIndex(expense => expense.id === parseInt(id));
        
        if (index !== -1) {
            const deleted = db.expenses.splice(index, 1);
            this.saveDatabase(db);
            return deleted[0];
        }
        return null;
    }

    // Delete all expenses
    deleteAllExpenses() {
        const db = this.getDatabase();
        db.expenses = [];
        this.saveDatabase(db);
    }

    // Get total spent
    getTotalSpent() {
        const expenses = this.getAllExpenses();
        return expenses.reduce((sum, expense) => sum + expense.amount, 0);
    }

    // Get this month's spending
    getMonthSpending() {
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        return this.getExpensesByDateRange(
            firstDay.toISOString().split('T')[0],
            lastDay.toISOString().split('T')[0]
        );
    }

    // Get spending by category
    getSpendingByCategory() {
        const expenses = this.getAllExpenses();
        const categoryMap = {};

        expenses.forEach(expense => {
            if (!categoryMap[expense.category]) {
                categoryMap[expense.category] = { total: 0, count: 0 };
            }
            categoryMap[expense.category].total += expense.amount;
            categoryMap[expense.category].count += 1;
        });

        return categoryMap;
    }

    // Get spending by payment method
    getSpendingByPaymentMethod() {
        const expenses = this.getAllExpenses();
        const methodMap = {};

        expenses.forEach(expense => {
            if (!methodMap[expense.paymentMethod]) {
                methodMap[expense.paymentMethod] = { total: 0, count: 0 };
            }
            methodMap[expense.paymentMethod].total += expense.amount;
            methodMap[expense.paymentMethod].count += 1;
        });

        return methodMap;
    }

    // Get monthly spending
    getMonthlySpendings() {
        const expenses = this.getAllExpenses();
        const monthlyMap = {};

        expenses.forEach(expense => {
            const date = new Date(expense.date);
            const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            if (!monthlyMap[month]) {
                monthlyMap[month] = { total: 0, count: 0 };
            }
            monthlyMap[month].total += expense.amount;
            monthlyMap[month].count += 1;
        });

        return monthlyMap;
    }

    // Get statistics
    getStatistics() {
        const expenses = this.getAllExpenses();
        const monthExpenses = this.getMonthSpending();
        
        const stats = {
            totalExpenses: expenses.length,
            totalSpent: this.getTotalSpent(),
            monthExpenses: monthExpenses.length,
            monthSpent: monthExpenses.reduce((sum, e) => sum + e.amount, 0),
            averageExpense: expenses.length > 0 ? this.getTotalSpent() / expenses.length : 0,
            highestExpense: expenses.length > 0 ? Math.max(...expenses.map(e => e.amount)) : 0,
            lowestExpense: expenses.length > 0 ? Math.min(...expenses.map(e => e.amount)) : 0,
            categoryBreakdown: this.getSpendingByCategory(),
            methodBreakdown: this.getSpendingByPaymentMethod(),
            monthlyBreakdown: this.getMonthlySpendings()
        };

        return stats;
    }

    // Export to CSV
    exportToCSV() {
        const expenses = this.getAllExpenses();
        
        if (expenses.length === 0) {
            return null;
        }

        // CSV Headers
        const headers = ['ID', 'Date', 'Category', 'Amount (₹)', 'Description', 'Payment Method', 'Created At'];
        const rows = expenses.map(expense => [
            expense.id,
            expense.date,
            expense.category,
            expense.amount,
            `"${expense.description || ''}"`,
            expense.paymentMethod,
            expense.createdAt
        ]);

        let csv = headers.join(',') + '\n';
        rows.forEach(row => {
            csv += row.join(',') + '\n';
        });

        return csv;
    }

    // Import from JSON
    importFromJSON(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            if (Array.isArray(data.expenses)) {
                const db = this.getDatabase();
                db.expenses = data.expenses;
                db.lastId = Math.max(...data.expenses.map(e => e.id), db.lastId);
                this.saveDatabase(db);
                return true;
            }
        } catch (error) {
            console.error('Import failed:', error);
            return false;
        }
    }

    // Get database size info
    getDatabaseSizeInfo() {
        const expenses = this.getAllExpenses();
        const db = this.getDatabase();
        const size = new Blob([JSON.stringify(db)]).size;
        
        return {
            totalExpenses: expenses.length,
            databaseSizeKB: (size / 1024).toFixed(2),
            storageUsed: `${(size / 1024).toFixed(2)} KB`
        };
    }

    // Search expenses
    searchExpenses(query) {
        const expenses = this.getAllExpenses();
        const lowerQuery = query.toLowerCase();

        return expenses.filter(expense => 
            expense.category.toLowerCase().includes(lowerQuery) ||
            expense.description.toLowerCase().includes(lowerQuery) ||
            expense.paymentMethod.toLowerCase().includes(lowerQuery) ||
            expense.amount.toString().includes(lowerQuery)
        );
    }

    // Backup database
    backupDatabase() {
        const db = this.getDatabase();
        return JSON.stringify(db, null, 2);
    }

    // Restore database
    restoreDatabase(backupData) {
        try {
            const db = JSON.parse(backupData);
            if (db.expenses && Array.isArray(db.expenses)) {
                localStorage.setItem(this.storageKey, JSON.stringify(db));
                return true;
            }
        } catch (error) {
            console.error('Restore failed:', error);
            return false;
        }
    }
}

// Create global database instance
const expenseDB = new ExpenseDatabase();
