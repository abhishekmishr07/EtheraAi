const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { errorHandler } = require('./middleware/errorHandler');
const seedDemoUsers = require('./scripts/seedDemoUsers');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const taskRoutes = require('./routes/taskRoutes');

if (!process.env.JWT_SECRET) {
  console.warn('⚠️  Warning: JWT_SECRET is not set. Set it before production.');
}

const app = express();

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ── CORS ──────────────────────────────────────
app.use(
  cors({
    origin: '*',
    credentials: true,
  })
);

// ── Body parser ───────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── Serve frontend static files ───────────────
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

// ── API health ────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    ok: true,
    name: 'EtheraAI Team Task Manager API',
    version: '1.0.0',
    author: 'Abhishek Mishra',
    db: 'MongoDB Atlas',
  });
});

// ── API Routes ────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);

// ── SPA fallback — serve index.html for all non-API routes ──
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
  }
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// ── Error handler ─────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────
const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await connectDB();
  console.log('✅ MongoDB Atlas connected');
  await seedDemoUsers();
  app.listen(PORT, () => {
    console.log(`🚀 EtheraAI server running on http://localhost:${PORT}`);
    console.log(`🌐 Frontend: http://localhost:${PORT}/`);
    console.log(`🔐 Auth API: http://localhost:${PORT}/api/auth`);
    console.log(`📁 Projects: http://localhost:${PORT}/api/projects`);
    console.log(`✅ Tasks:    http://localhost:${PORT}/api/tasks`);
  });
}

start().catch((err) => {
  console.error('❌ Failed to start server:', err.message);
  process.exit(1);
});
