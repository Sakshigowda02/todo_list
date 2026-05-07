const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const dbPath = path.resolve(__dirname, '..', process.env.DB_NAME || 'todo.db');
const db = new Database(dbPath, { verbose: console.log });

// Initialize Tables
const initDB = async () => {
  // Check if we need to migrate the users table to include 'superadmin' role
  const tableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'").get();
  if (tableInfo && !tableInfo.sql.includes('superadmin')) {
    console.log('[Database] Migrating users table to include superadmin role...');
    
    // Check if email column exists in current table
    const columns = db.prepare("PRAGMA table_info(users)").all();
    const hasEmail = columns.some(c => c.name === 'email');
    
    db.transaction(() => {
      db.prepare('ALTER TABLE users RENAME TO users_old').run();
      db.prepare(`
        CREATE TABLE users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE,
          password TEXT NOT NULL,
          role TEXT CHECK(role IN ('superadmin', 'admin', 'user')) DEFAULT 'user',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `).run();
      
      if (hasEmail) {
        db.prepare('INSERT INTO users (id, username, email, password, role, created_at) SELECT id, username, email, password, role, created_at FROM users_old').run();
      } else {
        db.prepare('INSERT INTO users (id, username, password, role, created_at) SELECT id, username, password, role, created_at FROM users_old').run();
      }
      
      db.prepare('DROP TABLE users_old').run();
    })();
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE,
      password TEXT NOT NULL,
      role TEXT CHECK(role IN ('superadmin', 'admin', 'user')) DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      task_name TEXT NOT NULL,
      priority TEXT CHECK(priority IN ('High', 'Medium', 'Low')) DEFAULT 'Medium',
      due_date TEXT,
      status TEXT DEFAULT 'Pending',
      completed BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );
  `);

  // Fix tasks table if it accidentally references users_old due to previous migration
  const tasksTableInfo = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='tasks'").get();
  if (tasksTableInfo && tasksTableInfo.sql.includes('users_old')) {
    console.log('[Database] Fixing tasks table foreign key reference...');
    db.transaction(() => {
      db.prepare('ALTER TABLE tasks RENAME TO tasks_old').run();
      db.prepare(`
        CREATE TABLE tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          task_name TEXT NOT NULL,
          priority TEXT CHECK(priority IN ('High', 'Medium', 'Low')) DEFAULT 'Medium',
          due_date TEXT,
          status TEXT DEFAULT 'Pending',
          completed BOOLEAN DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
      `).run();
      
      // Try to migrate data if tasks_old has any
      const count = db.prepare('SELECT COUNT(*) as count FROM tasks_old').get().count;
      if (count > 0) {
        db.prepare(`
          INSERT INTO tasks (id, user_id, task_name, priority, due_date, status, completed, created_at)
          SELECT id, user_id, task_name, priority, due_date, status, completed, created_at FROM tasks_old
        `).run();
      }
      
      db.prepare('DROP TABLE tasks_old').run();
    })();
  }

  // Create default admin if not exists
  const adminUsername = process.env.DEFAULT_ADMIN_USER || 'admin';
  const adminPassword = process.env.DEFAULT_ADMIN_PASS || 'admin123';
  
  const adminExists = db.prepare('SELECT * FROM users WHERE username = ?').get(adminUsername);
  if (!adminExists) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);
    db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(adminUsername, hashedPassword, 'superadmin');
    console.log(`[Database] Default superadmin account created (${adminUsername})`);
  } else if (adminExists.role !== 'superadmin') {
    // Ensure the primary admin always has superadmin role
    db.prepare('UPDATE users SET role = ? WHERE username = ?').run('superadmin', adminUsername);
    console.log(`[Database] Primary admin upgraded to superadmin (${adminUsername})`);
  }

};

module.exports = { db, initDB };

