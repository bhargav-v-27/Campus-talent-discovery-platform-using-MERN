const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Student', 'Faculty', 'Admin'], default: 'Student' },
  profile: {
    bio: String,
    cgpa: Number,
    skills: [{ name: String, level: String }],
    projects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Project' }],
    certificates: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Certificate' }],
    resume: String // file path
  },
  createdAt: { type: Date, default: Date.now },
  resetToken: { type: String },
  resetExpiry: { type: Date }
});

module.exports = mongoose.model('User', userSchema);