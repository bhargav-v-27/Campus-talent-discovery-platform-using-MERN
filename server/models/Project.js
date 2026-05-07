const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  image: String, // file path
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Project', projectSchema);