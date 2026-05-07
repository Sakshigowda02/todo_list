const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/db');

const generateToken = (id, username, role) => {
  return jwt.sign({ id, username, role }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @desc    Register new user
// @route   POST /api/auth/register
const registerUser = async (req, res) => {
  const { username, password, email } = req.body;

  if (!username || !password) {
    res.status(400);
    throw new Error('Please add all fields');
  }

  // Check if user exists
  const userExists = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (userExists) {
    res.status(400);
    throw new Error('User already exists');
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Force 'user' role for all new registrations
  const userRole = 'user';

  // Create user
  try {
    const info = db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(username, hashedPassword, userRole);
    res.status(201).json({
      id: info.lastInsertRowid,
      username,
      role: userRole,
      token: generateToken(info.lastInsertRowid, username, userRole)
    });
  } catch (error) {
    res.status(400);
    throw new Error('Invalid user data');
  }
};

// @desc    Authenticate user
// @route   POST /api/auth/login
const loginUser = async (req, res) => {
  const { username, password } = req.body;

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

  if (user && (await bcrypt.compare(password, user.password))) {
    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      token: generateToken(user.id, user.username, user.role)
    });
  } else {
    res.status(401);
    throw new Error('Invalid credentials');
  }
};


// @desc    Promote user to Admin (Admin only)
// @route   PUT /api/auth/promote/:userId
const promoteUser = async (req, res) => {
  const { userId } = req.params;
  const { newPassword, adminUsername, adminPassword } = req.body;

  if (!adminUsername || !adminPassword) {
    res.status(400);
    throw new Error('Please provide your admin credentials for verification');
  }

  // Verify superadmin credentials
  const admin = db.prepare('SELECT * FROM users WHERE username = ?').get(adminUsername);
  if (!admin || admin.role !== 'superadmin' || !(await bcrypt.compare(adminPassword, admin.password))) {
    res.status(401);
    throw new Error('Invalid superadmin verification credentials');
  }

  if (!newPassword) {
    res.status(400);
    throw new Error('Please provide a new password for the promoted account');
  }
  
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Hash new password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  db.prepare('UPDATE users SET role = ?, password = ? WHERE id = ?').run('admin', hashedPassword, userId);
  
  res.json({ message: `User ${user.username} promoted to admin and password updated successfully` });
};

// @desc    Get all users (Admin only)
// @route   GET /api/auth/users
const getUsers = (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    res.status(401);
    throw new Error('Not authorized as admin');
  }

  const users = db.prepare('SELECT id, username, role, created_at FROM users').all();
  res.json(users);
};

const demoteUser = async (req, res) => {
  const { userId } = req.params;
  const { adminUsername, adminPassword } = req.body;

  if (!adminUsername || !adminPassword) {
    res.status(400);
    throw new Error('Please provide your admin credentials for verification');
  }

  // Verify superadmin credentials
  const admin = db.prepare('SELECT * FROM users WHERE username = ?').get(adminUsername);
  if (!admin || admin.role !== 'superadmin' || !(await bcrypt.compare(adminPassword, admin.password))) {
    res.status(401);
    throw new Error('Invalid superadmin verification credentials');
  }

  const userToDemote = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!userToDemote) {
    res.status(404);
    throw new Error('User not found');
  }

  if (userToDemote.role === 'superadmin') {
    res.status(400);
    throw new Error('The superadmin cannot be demoted');
  }

  db.prepare('UPDATE users SET role = ? WHERE id = ?').run('user', userId);
  
  res.json({ message: `User ${userToDemote.username} has been demoted to user successfully` });
};

const deleteUser = async (req, res) => {
  const { userId } = req.params;
  const { adminUsername, adminPassword } = req.body;

  if (!adminUsername || !adminPassword) {
    res.status(400);
    throw new Error('Please provide your admin credentials for verification');
  }

  // Verify superadmin credentials
  const admin = db.prepare('SELECT * FROM users WHERE username = ?').get(adminUsername);
  if (!admin || admin.role !== 'superadmin' || !(await bcrypt.compare(adminPassword, admin.password))) {
    res.status(401);
    throw new Error('Invalid superadmin verification credentials');
  }

  const userToDelete = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!userToDelete) {
    res.status(404);
    throw new Error('User not found');
  }

  if (userToDelete.role === 'superadmin') {
    res.status(400);
    throw new Error('The superadmin cannot be deleted');
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  
  res.json({ message: `User ${userToDelete.username} deleted successfully` });
};

module.exports = { registerUser, loginUser, getUsers, promoteUser, demoteUser, deleteUser };


