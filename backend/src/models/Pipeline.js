import mongoose from 'mongoose';

const stageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  command: { type: String, required: true },
  status: { type: String, enum: ['pending', 'running', 'success', 'failed'], default: 'pending' },
  duration: { type: Number, default: 0 },
  logs: { type: String, default: '' },
});

const pipelineSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  repo: { type: String, required: true },
  branch: { type: String, default: 'main' },
  stages: [stageSchema],
  status: { type: String, enum: ['idle', 'running', 'success', 'failed'], default: 'idle' },
  totalBuilds: { type: Number, default: 0 },
  lastRun: { type: Date },
}, { timestamps: true });

export default mongoose.model('Pipeline', pipelineSchema);
