const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');

const DEMO_USERS = [
  { name: 'Demo Admin',  email: 'admin@test.com',  password: 'admin123',  role: 'admin'  },
  { name: 'Demo Member', email: 'member@test.com', password: 'member123', role: 'member' },
];

async function seedDemoUsers() {
  for (const u of DEMO_USERS) {
    const hashed = await bcrypt.hash(u.password, 10);
    const existing = await User.findOne({ email: u.email });
    if (existing) {
      // Always reset password & role so demo logins always work
      existing.password = hashed;
      existing.role = u.role;
      existing.name = u.name;
      await existing.save();
      console.log('[seed] Reset demo user:', u.email);
    } else {
      await User.create({ name: u.name, email: u.email, password: hashed, role: u.role });
      console.log('[seed] Created demo user:', u.email);
    }
  }
}

async function runStandalone() {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
  const uri = process.env.MONGO_URI;
  if (!uri) { console.error('MONGO_URI is not set'); process.exit(1); }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  await seedDemoUsers();
  await mongoose.disconnect();
  console.log('Seed finished.');
}

if (require.main === module) {
  runStandalone().catch((err) => { console.error(err); process.exit(1); });
}

module.exports = seedDemoUsers;
