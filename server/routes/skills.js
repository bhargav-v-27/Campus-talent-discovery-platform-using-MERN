const express = require('express');
const Skill = require('../models/Skill');
const { auth, roleCheck } = require('../middleware/auth');

const router = express.Router();

// Get skills for a user
router.get('/:userId', auth, async (req, res) => {
  try {
    const skills = await Skill.find({ userId: req.params.userId });
    res.json(skills);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Add skill
router.post('/', auth, async (req, res) => {
  try {
    const { name, level } = req.body;
    const skill = new Skill({ userId: req.user._id, name, level });
    await skill.save();
    res.status(201).json(skill);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update skill
router.put('/:id', auth, async (req, res) => {
  try {
    const skill = await Skill.findById(req.params.id);
    if (!skill || skill.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    skill.name = req.body.name || skill.name;
    skill.level = req.body.level || skill.level;
    await skill.save();
    res.json(skill);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete skill
router.delete('/:id', auth, async (req, res) => {
  try {
    const skill = await Skill.findById(req.params.id);
    if (!skill || skill.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    await Skill.findByIdAndDelete(req.params.id);
    res.json({ message: 'Skill deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;