const express = require('express');
const multer = require('multer');
const path = require('path');
const Project = require('../models/Project');
const { auth } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Get projects for a user
router.get('/:userId', auth, async (req, res) => {
  try {
    const projects = await Project.find({ userId: req.params.userId });
    res.json(projects);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Add project
router.post('/', auth, upload.single('image'), async (req, res) => {
  try {
    const { title, description, technologies, link } = req.body;
    const image = req.file ? req.file.filename : null;
    const techArray = technologies ? technologies.split(',') : [];
    const project = new Project({ userId: req.user._id, title, description, technologies: techArray, link, image });
    await project.save();
    res.status(201).json(project);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update project
router.put('/:id', auth, upload.single('image'), async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project || project.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    project.title = req.body.title || project.title;
    project.description = req.body.description || project.description;
    project.technologies = req.body.technologies ? req.body.technologies.split(',') : project.technologies;
    project.link = req.body.link || project.link;
    if (req.file) project.image = req.file.filename;
    await project.save();
    res.json(project);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete project
router.delete('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project || project.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    await project.remove();
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;