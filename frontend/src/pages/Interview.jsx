import { useState } from 'react';
import api from '../services/api';
import FeedbackCard from '../components/FeedbackCard';

export default function Interview() {
  const [category, setCategory] = useState('HR interview');
  const [answer, setAnswer] = useState('');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [question, setQuestion] = useState('Tell me about yourself.');
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setLoading(true);
    try {
      const { data } = await api.post('/ai/mock-interview', { category, answer, questionIndex });
      setFeedback(data);
      setQuestionIndex((index) => index + 1);
      if (data.sampleImprovedAnswer) setQuestion(data.sampleImprovedAnswer);
      await api.post('/practice', { activityType: 'interview', topic: `${category}: ${question}`, transcript: answer, duration: 180, feedback: data.unavailable ? null : data });
    } finally { setLoading(false); }
  };
  return <><header className="page-header"><h1>AI mock interview</h1></header><section className="card practice-card"><label>Interview category<select value={category} onChange={(e) => setCategory(e.target.value)}><option>HR interview</option><option>Technical interview</option><option>General communication interview</option></select></label><div className="question"><span>Question {questionIndex + 1}</span><h2>{question}</h2></div><form onSubmit={submit}><label>Your answer<textarea rows="7" value={answer} onChange={(e) => setAnswer(e.target.value)} required /></label><button className="button" disabled={loading}>{loading ? 'Evaluating...' : 'Submit answer'}</button></form></section><FeedbackCard feedback={feedback} /></>;
}
