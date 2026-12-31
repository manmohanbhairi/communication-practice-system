import mongoose from 'mongoose';

const progressSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  totalSessions: { type: Number, default: 0 },
  weeklyActivity: { type: [Number], default: [0, 0, 0, 0, 0, 0, 0] },
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.model('Progress', progressSchema);
