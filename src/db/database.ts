
import { SQLiteDatabase } from 'expo-sqlite';

export type Expense = {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
};

export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL
    );
  `);
}

export async function addExpense(
  db: SQLiteDatabase,
  title: string,
  amount: number,
  category: string
) {
  const date = new Date().toISOString().split('T')[0];

  const result = await db.runAsync(
    'INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)',
    [title, amount, category, date]
  );

  return result.lastInsertRowId;
}

export async function getExpenses(db: SQLiteDatabase) {
  return await db.getAllAsync<Expense>(
    'SELECT * FROM expenses ORDER BY id DESC'
  );
}

export async function updateExpense(
  db: SQLiteDatabase,
  title: string,
  amount: number,
  category: string,
  id: number
) {
  await db.runAsync(
    'UPDATE expenses SET title = ?, amount = ?, category = ? WHERE id = ?',
    [title, amount, category, id]
  );
}

export async function deleteExpense(
  db: SQLiteDatabase,
  id: number
) {
  await db.runAsync(
    'DELETE FROM expenses WHERE id = ?',
    [id]
  );
}

export async function getTotalSpend(db: SQLiteDatabase) {
  const result = await db.getFirstAsync<{ total: number }>(
    'SELECT SUM(amount) AS total FROM expenses'
  );

  return result?.total ?? 0;
}
