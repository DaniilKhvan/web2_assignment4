const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { connectDB } = require('../config/db');

async function register(req, res) {
  const { username, password, role = 'user' } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  try {
    const db = await connectDB();
    const users = db.collection('users');

    const existing = await users.findOne({ username });
    if (existing) return res.status(409).json({ error: 'Username taken' });

    const hashed = await bcrypt.hash(password, 12);

    const result = await users.insertOne({
      username,
      password: hashed,
      role,           // 'user' or 'admin'
      createdAt: new Date()
    });

    res.status(201).json({ message: 'User created', userId: result.insertedId });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
}

async function login(req, res) {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing credentials' });

  try {
    const db = await connectDB();
    const user = await db.collection('users').findOne({ username });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user._id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
}

async function getMe(req, res) {
  try {
    const db = await connectDB();
    const user = await db.collection('users').findOne(
      { _id: req.user.id },
      { projection: { password: 0 } }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
}

// logout is client-side (discard token) — or implement token blacklist if needed

async function logout(req, res){
  // For this simple implementation we don't maintain server-side session state.
  // Clients should discard the token. Respond with 200 to acknowledge.
  return res.status(200).json({ message: 'Logged out' });
}

module.exports = { register, login, getMe, logout };