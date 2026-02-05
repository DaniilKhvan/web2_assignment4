const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { createTask, getMyTasks, getTask, updateTask, deleteTask } = require('../controllers/taskController');

router.post('/', authenticateToken, createTask);
router.get('/', authenticateToken, getMyTasks);     // only own tasks
router.get('/:id', getTask);                        // public read
router.patch('/:id', authenticateToken, updateTask);
router.delete('/:id', authenticateToken, deleteTask);

module.exports = router;