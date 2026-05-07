const { db } = require('../config/db');

// @desc    Get all tasks (User: own, Admin: all)
// @route   GET /api/tasks
const getTasks = (req, res) => {
  let tasks;
  if (req.user.role === 'admin' || req.user.role === 'superadmin') {
    tasks = db.prepare(`
      SELECT tasks.*, users.username as owner_name 
      FROM tasks 
      JOIN users ON tasks.user_id = users.id 
      ORDER BY tasks.created_at DESC
    `).all();
  } else {
    tasks = db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  }
  res.json(tasks);
};

// @desc    Create new task
// @route   POST /api/tasks
const createTask = (req, res) => {
  const { task_name, priority, due_date } = req.body;
  console.log('[Backend] Creating task for user:', req.user.id, { task_name, priority, due_date });

  if (!task_name) {
    res.status(400);
    throw new Error('Please add a task name');
  }

  try {
    const info = db.prepare(`
      INSERT INTO tasks (user_id, task_name, priority, due_date)
      VALUES (?, ?, ?, ?)
    `).run(req.user.id, task_name, priority || 'Medium', due_date || null);

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(Number(info.lastInsertRowid));
    res.status(201).json(task);
  } catch (error) {
    console.error('[Backend] Task Creation Error:', error);
    res.status(500).json({ message: 'Failed to create task', error: error.message });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
const updateTask = (req, res) => {
  const { task_name, priority, due_date, completed, status } = req.body;
  const { id } = req.params;

  // Check if task exists
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }

  // Permission Check: Admin/Superadmin can edit anything. User can only edit own.
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin' && task.user_id !== req.user.id) {
    res.status(401);
    throw new Error('Not authorized');
  }

  db.prepare(`
    UPDATE tasks 
    SET task_name = ?, priority = ?, due_date = ?, completed = ?, status = ?
    WHERE id = ?
  `).run(
    task_name || task.task_name, 
    priority || task.priority, 
    due_date || task.due_date, 
    completed !== undefined ? (completed ? 1 : 0) : task.completed,
    status || (completed ? 'Completed' : 'Pending'),
    id
  );

  res.json(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id));
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
const deleteTask = (req, res) => {
  const { id } = req.params;

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }

  // ADMIN/SUPERADMIN: can delete anything. 
  // USER: can only delete their OWN tasks that are COMPLETED.
  if (req.user.role === 'admin' || req.user.role === 'superadmin') {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  } else {
    if (task.user_id !== req.user.id) {
      res.status(401);
      throw new Error('Not authorized');
    }
    if (!task.completed) {
      res.status(400);
      throw new Error('Users can only delete completed tasks');
    }
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  }

  res.json({ id });
};

// @desc    Get tasks by User ID (Admin only)
// @route   GET /api/tasks/user/:userId
const getTasksByUserId = (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    res.status(401);
    throw new Error('Not authorized as admin');
  }

  const { userId } = req.params;
  const tasks = db.prepare(`
    SELECT tasks.*, users.username as owner_name 
    FROM tasks 
    JOIN users ON tasks.user_id = users.id 
    WHERE tasks.user_id = ? 
    ORDER BY tasks.created_at DESC
  `).all(userId);
  res.json(tasks);
};


module.exports = { getTasks, createTask, updateTask, deleteTask, getTasksByUserId };

