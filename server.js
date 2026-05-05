import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

import connectDB from './config/db.js';
import authRoutes    from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import taskRoutes    from './routes/taskRoutes.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 5000;

// ──────────────────────────────────────────────
// Middleware
// ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ──────────────────────────────────────────────
// Serve frontend static files
// ──────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'frontend')));

// ──────────────────────────────────────────────
// Health-check route
// ──────────────────────────────────────────────
// Frontend is served as static; API health check at /api
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API Running',
    version: '1.0.0',
    endpoints: { users:'/api/users', projects:'/api/projects', tasks:'/api/tasks' },
  });
});

// ──────────────────────────────────────────────
// API Routes
// ──────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks',    taskRoutes);

// ──────────────────────────────────────────────
// 404 Handler — unmatched routes
// ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ──────────────────────────────────────────────
// Central Error Handler (must be last)
// ──────────────────────────────────────────────
app.use(errorHandler);

// ──────────────────────────────────────────────
// Connect to DB → then start server
// ──────────────────────────────────────────────
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    console.log(`🌐 Health check:  http://localhost:${PORT}/`);
    console.log(`🔑 Auth API:      http://localhost:${PORT}/api/auth`);
    console.log(`📁 Projects API:  http://localhost:${PORT}/api/projects`);
    console.log(`✅ Tasks API:     http://localhost:${PORT}/api/tasks`);
  });
});
