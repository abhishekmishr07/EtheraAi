require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { errorHandler } = require('./middleware/errorHandler');
const seedDemoUsers = require('./scripts/seedDemoUsers');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const taskRoutes = require('./routes/taskRoutes');
const pkg = require('./package.json');

if (!process.env.JWT_SECRET) {
  console.warn('Warning: JWT_SECRET is not set. Set it before production.');
}

const app = express();

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

function parseCorsOrigin() {
  const raw = process.env.FRONTEND_URL;
  if (!raw) return true;
  const list = raw.split(',').map((s) => s.trim()).filter(Boolean);
  if (list.length === 0) return true;
  if (list.length === 1) return list[0];
  return (origin, cb) => {
    if (!origin || list.includes(origin)) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  };
}

app.use(
  cors({
    origin: parseCorsOrigin(),
    credentials: true,
  })
);
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    name: 'Ethera Team Task Manager API',
    version: pkg.version,
    author: 'Abhishek Mishra',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);

app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await connectDB();
  await seedDemoUsers();
  app.listen(PORT, () => {
    console.log(`Ethera Team Task Manager API — listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
