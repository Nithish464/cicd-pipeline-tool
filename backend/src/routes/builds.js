import express from 'express';
import Build from '../models/Build.js';
import Pipeline from '../models/Pipeline.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();
router.use(authMiddleware);

const FAKE_LOGS = {
  'Install': '> npm install\nadded 1342 packages in 12s\n✓ Dependencies installed',
  'Test': '> npm test\nRun tests...\n✓ 24 passed, 0 failed\nCoverage: 87%',
  'Build': '> npm run build\nCompiling...\n✓ Build successful (2.4MB)',
  'Deploy': '> docker build -t app:latest .\n✓ Image built\n> docker push registry/app:latest\n✓ Deployed successfully',
  'Lint': '> eslint src/\n✓ No linting errors found',
  'default': '> Running stage...\n✓ Stage completed successfully',
};

function getLog(name) {
  return FAKE_LOGS[name] || FAKE_LOGS['default'];
}

async function simulateBuild(build, pipeline) {
  const start = Date.now();
  build.status = 'running';
  await build.save();

  await Pipeline.findByIdAndUpdate(pipeline._id, { status: 'running', lastRun: new Date() });

  for (let i = 0; i < build.stages.length; i++) {
    build.stages[i].status = 'running';
    await build.save();

    // Simulate stage duration (2-5 seconds)
    const duration = Math.floor(Math.random() * 3000) + 2000;
    await new Promise(r => setTimeout(r, duration));

    // 90% success rate
    const success = Math.random() > 0.1;
    build.stages[i].status = success ? 'success' : 'failed';
    build.stages[i].duration = duration;
    build.stages[i].logs = getLog(build.stages[i].name);

    await build.save();

    if (!success) {
      build.status = 'failed';
      build.duration = Date.now() - start;
      await build.save();
      await Pipeline.findByIdAndUpdate(pipeline._id, { status: 'failed' });
      return;
    }
  }

  build.status = 'success';
  build.duration = Date.now() - start;
  await build.save();
  await Pipeline.findByIdAndUpdate(pipeline._id, { status: 'success', totalBuilds: pipeline.totalBuilds + 1 });
}

// Trigger a build
router.post('/trigger/:pipelineId', async (req, res) => {
  try {
    const pipeline = await Pipeline.findOne({ _id: req.params.pipelineId, user: req.user.id });
    if (!pipeline) return res.status(404).json({ error: 'Pipeline not found' });

    const stages = pipeline.stages.map(s => ({
      name: s.name,
      status: 'pending',
      duration: 0,
      logs: '',
    }));

    const build = await Build.create({
      pipeline: pipeline._id,
      user: req.user.id,
      status: 'running',
      stages,
      triggeredBy: 'manual',
    });

    // Run simulation in background
    simulateBuild(build, pipeline);

    res.json(build);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get builds for a pipeline
router.get('/pipeline/:pipelineId', async (req, res) => {
  try {
    const builds = await Build.find({ pipeline: req.params.pipelineId }).sort({ createdAt: -1 }).limit(10);
    res.json(builds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single build (for polling)
router.get('/:id', async (req, res) => {
  try {
    const build = await Build.findById(req.params.id);
    res.json(build);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all builds for user
router.get('/', async (req, res) => {
  try {
    const builds = await Build.find({ user: req.user.id })
      .populate('pipeline', 'name repo')
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(builds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
