const { ObjectId } = require('mongodb');
const { connectDB } = require('../config/db');

async function createTask(req, res) {
  const { title, description } = req.body;
  if (!title || !description) {
    return res.status(400).json({ error: 'Title and description are required' });
  }

  try {
    const db = await connectDB();
    const result = await db.collection('tasks').insertOne({
      title,
      description,
      status: 'pending',
      owner: req.user.id,               // important!
      createdAt: new Date(),
      updatedAt: new Date()
    });

    res.status(201).json({ id: result.insertedId, ...req.body, status: 'pending' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create task' });
  }
}

async function getMyTasks(req, res) {
  try {
    const db = await connectDB();
    const tasks = await db.collection('tasks')
      .find({ owner: req.user.id })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
}

async function getTask(req, res) {
  try {
    const db = await connectDB();
    const task = await db.collection('tasks').findOne({ _id: new ObjectId(req.params.id) });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Anyone can read (per assignment)
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
}

async function updateTask(req, res) {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required for update' });

  try {
    const db = await connectDB();
    const task = await db.collection('tasks').findOne({ _id: new ObjectId(req.params.id) });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (task.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to update this task' });
    }

    await db.collection('tasks').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: { status, updatedAt: new Date() } }
    );

    res.json({ message: 'Task updated', status });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
}

async function deleteTask(req, res) {
  try {
    const db = await connectDB();
    const task = await db.collection('tasks').findOne({ _id: new ObjectId(req.params.id) });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (task.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this task' });
    }

    await db.collection('tasks').deleteOne({ _id: new ObjectId(req.params.id) });

    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { createTask, getMyTasks, getTask, updateTask, deleteTask };