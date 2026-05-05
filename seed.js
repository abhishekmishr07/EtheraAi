/**
 * seed.js — Creates / resets demo users with correct passwords & roles
 * Usage: node seed.js
 */
import 'dotenv/config';
import mongoose  from 'mongoose';
import User      from './models/User.js';
import connectDB from './config/db.js';

const DEMO_USERS = [
  { name: 'Admin User',  email: 'admin@test.com',  password: 'admin123',  role: 'admin'  },
  { name: 'Member User', email: 'member@test.com', password: 'member123', role: 'member' },
];

async function seed() {
  await connectDB();

  for (const u of DEMO_USERS) {
    let user = await User.findOne({ email: u.email }).select('+password');
    if (user) {
      user.name     = u.name;
      user.password = u.password;   // will be hashed by pre-save hook
      user.role     = u.role;
      await user.save();
      console.log(`✅ Reset: ${u.email} (${u.role})`);
    } else {
      await User.create(u);
      console.log(`✅ Created: ${u.email} (${u.role})`);
    }
  }

  console.log('\n🎉 Seeding complete!');
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed error:', err.message);
  process.exit(1);
});
