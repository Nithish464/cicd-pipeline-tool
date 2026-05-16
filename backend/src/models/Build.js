import mongoose from 'mongoose';

const buildSchema = new mongoose.Schema({
  pipeline: { type: mongoose.Schema.Types.ObjectId, ref: 'Pipeline', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['running', 'success', 'failed'], default: 'running' },
  stages: [{
    name: String,
    status: { type: String, enum: ['pending', 'running', 'success', 'failed'], default: 'pending' },
    duration: Number,
    logs: String,
  }],
  duration: { type: Number, default: 0 },
  triggeredBy: { type: String, default: 'manual' },
}, { timestamps: true });

export default mongoose.model('Build', buildSchema);
