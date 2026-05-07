const express = require('express');
const multer = require('multer');
const path = require('path');
const Certificate = require('../models/Certificate');
const { auth } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Get certificates for a user
router.get('/:userId', auth, async (req, res) => {
  try {
    const certificates = await Certificate.find({ userId: req.params.userId });
    res.json(certificates);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Add certificate
router.post('/', auth, upload.single('file'), async (req, res) => {
  try {
    const { title, issuer, date } = req.body;
    const file = req.file ? req.file.filename : null;
    const certificate = new Certificate({ userId: req.user._id, title, issuer, date, file });
    await certificate.save();
    res.status(201).json(certificate);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update certificate
router.put('/:id', auth, upload.single('file'), async (req, res) => {
  try {
    const certificate = await Certificate.findById(req.params.id);
    if (!certificate || certificate.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    certificate.title = req.body.title || certificate.title;
    certificate.issuer = req.body.issuer || certificate.issuer;
    certificate.date = req.body.date || certificate.date;
    if (req.file) certificate.file = req.file.filename;
    await certificate.save();
    res.json(certificate);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete certificate
router.delete('/:id', auth, async (req, res) => {
  try {
    const certificate = await Certificate.findById(req.params.id);
    if (!certificate || certificate.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    await certificate.remove();
    res.json({ message: 'Certificate deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;