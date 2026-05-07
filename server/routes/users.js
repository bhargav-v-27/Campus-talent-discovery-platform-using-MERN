const express = require('express');
const User = require('../models/User');
const Skill = require('../models/Skill');
const { auth, roleCheck } = require('../middleware/auth');

const router = express.Router();

// Get all users (admin + faculty allowed)
router.get('/', auth, roleCheck(['Admin', 'Faculty']), async (req, res) => {
  try {
    const { role, search } = req.query;
    let query = {};
    if (role) query.role = { $regex: new RegExp(`^${role}$`, 'i') };
    if (search) query.name = { $regex: search, $options: 'i' };

    const users = await User.find(query).select('-password')
      .populate('profile.projects')
      .populate('profile.certificates');

    // Attach skills from the Skill collection
    const userIds = users.map(u => u._id);
    const allSkills = await Skill.find({ userId: { $in: userIds } });

    const enriched = users.map(u => {
      const obj = u.toObject();
      obj.profile = obj.profile || {};
      obj.profile.skills = allSkills.filter(sk => sk.userId.toString() === u._id.toString());
      return obj;
    });

    res.json(enriched);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get user by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password').populate('profile.projects').populate('profile.certificates');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update user (admin only)
router.put('/:id', auth, roleCheck(['Admin']), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    user.role = req.body.role || user.role;
    await user.save();
    res.json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete user (admin only)
router.delete('/:id', auth, roleCheck(['Admin']), async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;