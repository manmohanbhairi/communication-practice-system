import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password) {
  console.error('Usage: node utils/createFaculty.js "Faculty Name" faculty@example.com "strong-password"');
  process.exit(1);
}
await connectDB();
const existing = await User.findOne({ email: email.toLowerCase() });
if (existing) {
  console.error('A user with that email already exists');
  process.exit(1);
}
await User.create({ name, email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role: 'faculty' });
console.log('Faculty account created');
process.exit(0);
