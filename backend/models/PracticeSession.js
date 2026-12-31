import mongoose from 'mongoose';

const visualAnalysisSchema = new mongoose.Schema({
  sampleCount: { type: Number, min: 0, default: 0 },
  faceVisiblePercent: { type: Number, min: 0, max: 100, default: null },
  multipleFaceSamples: { type: Number, min: 0, default: 0 },
  cameraFacingPercent: { type: Number, min: 0, max: 100, default: null },
  trackingStabilityPercent: { type: Number, min: 0, max: 100, default: null },
  headMovementEventsPerMinute: { type: Number, min: 0, default: null },
  mouthMovementSamples: { type: Number, min: 0, default: 0 },
  upperBodySamples: { type: Number, min: 0, default: 0 },
  levelShoulderPercent: { type: Number, min: 0, max: 100, default: null },
}, { _id: false });

const speechMetricsSchema = new mongoose.Schema({
  transcriptWordCount: { type: Number, min: 0, default: 0 },
  wordsPerMinute: { type: Number, min: 0, default: null },
  pauseCount: { type: Number, min: 0, default: 0 },
  estimatedSilenceSeconds: { type: Number, min: 0, default: 0 },
}, { _id: false });

const practiceSessionSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  activityType: { type: String, enum: ['speaking', 'discussion', 'presentation', 'interview'], required: true },
  topic: { type: String, required: true, trim: true },
  transcript: { type: String, default: '' },
  duration: { type: Number, min: 0, default: 0 },
  speechMetrics: { type: speechMetricsSchema, default: null },
  visualAnalysis: { type: visualAnalysisSchema, default: null },
}, { timestamps: true });

export default mongoose.model('PracticeSession', practiceSessionSchema);
