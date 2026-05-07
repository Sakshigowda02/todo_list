const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getUsers, promoteUser, demoteUser, deleteUser } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/users', protect, getUsers);
router.put('/promote/:userId', protect, promoteUser);
router.put('/demote/:userId', protect, demoteUser);
router.delete('/user/:userId', protect, deleteUser);

module.exports = router;


