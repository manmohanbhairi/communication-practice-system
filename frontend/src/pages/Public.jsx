import { Link } from 'react-router-dom';

export function Home() {
  return (
    <main className="public">
      <nav className="topnav">
        <Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">C</span><span className="brand-copy">Communica<small>COMMUNICATION PRACTICE</small></span></Link>
        <div><Link to="/about">About</Link><Link to="/faculty/login">Faculty portal</Link><Link to="/login">Sign in</Link><Link className="button" to="/register">Student registration</Link></div>
      </nav>
      <section className="hero">
        <div><span className="eyebrow">Academic communication learning</span><h1>Communicate with clarity and confidence.</h1><p>Build professional speaking skills through structured practice, thoughtful feedback, and live learning with your academic community.</p><div className="actions"><Link className="button" to="/register">Create student account</Link><Link className="button secondary" to="/about">Explore the platform</Link></div></div>
        <div className="hero-card"><span className="eyebrow">A thoughtful practice routine</span><h2>Progress, one response at a time</h2><p>Choose a topic, organize your ideas, and learn from clear, constructive feedback.</p><div className="hero-progress"><span /></div><p className="muted">Speaking · Presentations · Interviews · Online classes</p></div>
      </section>
    </main>
  );
}

export function About() {
  return <main className="public"><nav className="topnav"><Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">C</span><span className="brand-copy">Communica<small>COMMUNICATION PRACTICE</small></span></Link><div><Link to="/faculty/login">Faculty portal</Link><Link to="/login">Sign in</Link></div></nav><section className="prose"><span className="eyebrow">About Communica</span><h1>A practical workspace for professional communication.</h1><p>Communica helps engineering students practise speaking in a structured, low-pressure environment and gives faculty a place to support learning.</p><div className="grid"><article className="card"><h2>Practise regularly</h2><p>Speak, discuss, present, and prepare for interviews with guided activities.</p></article><article className="card"><h2>Receive useful guidance</h2><p>AI feedback focuses on clarity, structure, relevance, and constructive next steps.</p></article><article className="card"><h2>Learn together</h2><p>Join scheduled online classes and build communication skills with your academic community.</p></article></div></section></main>;
}
