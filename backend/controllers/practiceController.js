import PracticeSession from '../models/PracticeSession.js';
import Feedback from '../models/Feedback.js';
import Participation from '../models/Participation.js';

export async function createPractice(req, res) {
  const { activityType, topic, transcript = '', duration = 0, activityId, feedback, speechMetrics = null, visualAnalysis = null } = req.body;
  if (!['speaking', 'discussion', 'presentation', 'interview'].includes(activityType) || !topic) {
    return res.status(400).json({ message: 'Valid activityType and topic are required' });
  }
  const session = await PracticeSession.create({
    studentId: req.user.id,
    activityType,
    topic,
    transcript,
    duration,
    speechMetrics,
    visualAnalysis,
  });
  let savedFeedback = null;
  if (feedback) {
    savedFeedback = await Feedback.create({
      studentId: req.user.id,
      practiceSessionId: session._id,
      strengths: feedback.strengths || [],
      improvementAreas: feedback.improvementAreas || [],
      suggestions: feedback.suggestions || [],
      sampleImprovedAnswer: feedback.sampleImprovedAnswer || '',
    });
  }
  if (activityId) await Participation.findOneAndUpdate(
    { studentId: req.user.id, activityId },
    { status: 'completed', completedAt: new Date() },
    { upsert: true }
  );
  res.status(201).json({ session, feedback: savedFeedback });
}

export async function history(req, res) {
  const sessions = await PracticeSession.find({ studentId: req.user.id }).sort({ createdAt: -1 });
  res.json(sessions);
}

export async function getPractice(req, res) {
  const session = await PracticeSession.findOne({ _id: req.params.id, studentId: req.user.id });
  if (!session) return res.status(404).json({ message: 'Practice session not found' });
  const feedback = await Feedback.findOne({ practiceSessionId: session._id });
  res.json({ session, feedback });
}
