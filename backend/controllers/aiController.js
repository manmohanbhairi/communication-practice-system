import { generateJson } from '../services/aiService.js';

export async function speakingFeedback(req, res) {
  const { topic, transcript } = req.body;
  if (!topic || !transcript) return res.status(400).json({ message: 'Topic and transcript are required' });
  const feedback = await generateJson(`Act as a respectful communication coach. Topic: "${topic}". Transcript: "${transcript}". Evaluate only relevance, clarity, grammar, structure and communication suggestions. Do not claim to assess pronunciation, emotions or confidence from text alone.`);
  res.json(feedback);
}

export async function groupDiscussion(req, res) {
  const { topic, messages = [] } = req.body;
  if (!topic) return res.status(400).json({ message: 'Topic is required' });
  const feedback = await generateJson(`Create the next turn for an AI-only group discussion on "${topic}". Conversation: ${JSON.stringify(messages)}. Ask one follow-up and present one viewpoint. Also return structured feedback for the student's latest response when available.`);
  res.json(feedback);
}

export async function presentationFeedback(req, res) {
  const { topic, transcript } = req.body;
  if (!topic || !transcript) return res.status(400).json({ message: 'Topic and transcript are required' });
  const feedback = await generateJson(`Evaluate this presentation practice on "${topic}". Transcript: "${transcript}". Address introduction, structure, clarity, relevance and conclusion.`);
  res.json(feedback);
}

export async function mockInterview(req, res) {
  const { category, answer = '', questionIndex = 0 } = req.body;
  if (!category) return res.status(400).json({ message: 'Interview category is required' });
  const feedback = await generateJson(`Act as an AI interview coach for category "${category}". Current question index ${questionIndex}. Student answer: "${answer}". Generate a useful next question or feedback in strengths, improvementAreas, suggestions and sampleImprovedAnswer.`);
  res.json(feedback);
}
