export default function FeedbackCard({ feedback, title = 'AI feedback' }) {
  if (!feedback) return null;
  if (feedback.unavailable) return <div className="alert warning" role="status">{feedback.suggestions?.[0] || 'AI feedback is unavailable.'}</div>;
  return (
    <section className="card feedback-card">
      <h2>{title}</h2>
      {[
        ['Strengths', feedback.strengths],
        ['Areas for improvement', feedback.improvementAreas],
        ['Suggestions', feedback.suggestions],
      ].map(([label, items]) => (
        <div key={label}>
          <h3>{label}</h3>
          {items?.length ? <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p>No items provided.</p>}
        </div>
      ))}
      {feedback.sampleImprovedAnswer && <><h3>Sample improved answer</h3><p>{feedback.sampleImprovedAnswer}</p></>}
    </section>
  );
}
