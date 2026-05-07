const express = require('express');
const router = express.Router();
const { getTasks, createTask, updateTask, deleteTask, getTasksByUserId } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/').get(getTasks).post(createTask);
router.route('/:id').put(updateTask).delete(deleteTask);
router.get('/user/:userId', getTasksByUserId);

module.exports = router;

