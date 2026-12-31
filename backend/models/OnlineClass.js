import mongoose from 'mongoose';

const onlineClassSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  subject: { type: String, required: true, trim: true, maxlength: 120 },
  topic: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  facultyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  scheduledDate: { type: Date, required: true },
  startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  timeZone: { type: String, required: true, maxlength: 100 },
  status: { type: String, enum: ['scheduled', 'live', 'completed'], default: 'scheduled', index: true },
  roomName: { type: String, required: true, unique: true, select: false },
}, { timestamps: true });

onlineClassSchema.index({ status: 1, scheduledDate: 1, startTime: 1 });

export default mongoose.model('OnlineClass', onlineClassSchema);
