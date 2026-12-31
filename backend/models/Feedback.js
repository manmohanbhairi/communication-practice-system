import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  practiceSessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'PracticeSession', required: true },
  strengths: { type: [String], default: [] },
  improvementAreas: { type: [String], default: [] },
  suggestions: { type: [String], default: [] },
  sampleImprovedAnswer: { type: String, default: '' },
}, { timestamps: true });

export default mongoose.model('Feedback', feedbackSchema);
