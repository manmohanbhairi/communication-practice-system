import { useState } from 'react';
import api from '../services/api';

export default function Discussion() {
  const [topic, setTopic] = useState('Should artificial intelligence be used to evaluate student communication?');
  const [messages, setMessages] = useState([]);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const send = async (event) => {
    event.preventDefault();
    if (!answer.trim()) return;
    setLoading(true); setError('');
    const next = [...messages, { role: 'student', text: answer }];
    setMessages(next); setAnswer('');
    try {
      const { data } = await api.post('/ai/group-discussion', { topic, messages: next });
      setMessages([...next, { role: 'AI participant', text: data.sampleImprovedAnswer || data.suggestions?.[0] || data.improvementAreas?.[0] || 'Do you agree or disagree, and what evidence supports your view?' }]);
      await api.post('/practice', {
        activityType: 'discussion',
        topic,
        transcript: next.map((message) => `${message.role}: ${message.text}`).join('\n'),
        duration: 180,
        feedback: data.unavailable ? null : data,
      });
    } catch (err) { setError(err.response?.data?.message || 'Unable to continue the discussion'); }
    finally { setLoading(false); }
  };
  return <><header className="page-header"><h1>AI group discussion</h1></header><section className="card discussion-card"><label>Discussion topic<input value={topic} onChange={(e) => setTopic(e.target.value)} /></label><div className="messages" aria-live="polite">{messages.map((message, index) => <div className={`message ${message.role === 'student' ? 'student' : 'ai'}`} key={index}><strong>{message.role === 'student' ? 'You' : 'AI participant'}</strong><p>{message.text}</p></div>)}</div>{error && <div className="alert">{error}</div>}<form className="actions" onSubmit={send}><input aria-label="Your viewpoint" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Share your viewpoint..." /><button className="button" disabled={loading}>{loading ? 'Thinking...' : 'Send'}</button></form></section></>;
}
