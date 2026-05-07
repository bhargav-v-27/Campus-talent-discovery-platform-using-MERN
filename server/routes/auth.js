const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const User = require('../models/User');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Certificate = require('../models/Certificate');
const { auth } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ error: 'Email already exists. Please use a different email or log in.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ name, email: email.toLowerCase(), password: hashedPassword, role });
    await user.save();
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'your-secret-key');
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.email) {
      return res.status(409).json({ error: 'Email already exists. Please use a different email or log in.' });
    }
    res.status(400).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'your-secret-key');
    res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const skills = await Skill.find({ userId: req.user._id });
    const projects = await Project.find({ userId: req.user._id });
    const certificates = await Certificate.find({ userId: req.user._id });

    const profileUser = user.toObject();
    profileUser.profile = profileUser.profile || {};
    profileUser.profile.skills = skills;
    profileUser.profile.projects = projects;
    profileUser.profile.certificates = certificates;
    if (profileUser.profile.resume) {
      profileUser.profile.resumeUrl = `/uploads/${profileUser.profile.resume}`;
    }

    res.json(profileUser);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Upload resume
router.post('/profile/resume', auth, upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Resume file is required.' });
    }
    const user = await User.findById(req.user._id);
    user.profile = user.profile || {};
    user.profile.resume = req.file.filename;
    await user.save();
    res.json({ resumeUrl: `/uploads/${req.file.filename}` });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { bio, cgpa } = req.body;
    req.user.profile = req.user.profile || {};
    req.user.profile.bio = bio;
    req.user.profile.cgpa = cgpa;
    await req.user.save();
    res.json(req.user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Forgot password — generate reset token
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ error: 'No account found with that email.' });

    const crypto = require('crypto');
    const token = crypto.randomBytes(24).toString('hex');
    user.resetToken = token;
    user.resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const resetLink = `http://localhost:3000/reset-password/${token}`;
    // In production: send resetLink via email (nodemailer)
    res.json({ message: 'Reset link generated successfully.', resetLink });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Reset password — use token
router.post('/reset-password/:token', async (req, res) => {
  try {
    const user = await User.findOne({
      resetToken: req.params.token,
      resetExpiry: { $gt: new Date() }
    });
    if (!user) return res.status(400).json({ error: 'Reset link is invalid or has expired.' });

    const { password } = req.body;
    if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    user.password = await bcrypt.hash(password, 10);
    user.resetToken = undefined;
    user.resetExpiry = undefined;
    await user.save();

    res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;