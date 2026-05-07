const express = require('express');
const ShortlistedStudent = require('../models/ShortlistedStudent');
const { auth, roleCheck } = require('../middleware/auth');

const router = express.Router();

// Get shortlisted students for admin
router.get('/', auth, roleCheck(['Admin']), async (req, res) => {
  try {
    const shortlists = await ShortlistedStudent.find({ adminId: req.user._id })
      .populate('studentId', 'name email profile');
    // Normalize field name so frontend can use .student._id
    const normalized = shortlists.map(s => ({
      ...s.toObject(),
      student: s.studentId
    }));
    res.json(normalized);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Shortlist a student
router.post('/', auth, roleCheck(['Admin']), async (req, res) => {
  try {
    const { studentId, notes } = req.body;
    // Prevent duplicate shortlisting
    const existing = await ShortlistedStudent.findOne({ adminId: req.user._id, studentId });
    if (existing) return res.status(409).json({ error: 'Student already shortlisted.' });

    const shortlist = new ShortlistedStudent({ adminId: req.user._id, studentId, notes });
    await shortlist.save();
    res.status(201).json(shortlist);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update shortlist notes
router.put('/:id', auth, roleCheck(['Admin']), async (req, res) => {
  try {
    const shortlist = await ShortlistedStudent.findById(req.params.id);
    if (!shortlist || shortlist.adminId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    shortlist.notes = req.body.notes || shortlist.notes;
    await shortlist.save();
    res.json(shortlist);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Remove from shortlist — by studentId (used by AdminDashboard)
router.delete('/:studentId', auth, roleCheck(['Admin']), async (req, res) => {
  try {
    const result = await ShortlistedStudent.findOneAndDelete({
      adminId: req.user._id,
      studentId: req.params.studentId
    });
    if (!result) return res.status(404).json({ error: 'Shortlist entry not found.' });
    res.json({ message: 'Removed from shortlist' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;