import mongoose from 'mongoose';

const participationSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  activityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity', required: true },
  status: { type: String, enum: ['started', 'completed'], default: 'started' },
  completedAt: Date,
}, { timestamps: true });

participationSchema.index({ studentId: 1, activityId: 1 }, { unique: true });
export default mongoose.model('Participation', participationSchema);
