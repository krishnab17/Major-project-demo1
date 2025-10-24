// PATH: resume-builder/client/src/pages/MatchDetails.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../configs/api';
import './MatchDetails.css';

const chip =
  'inline-flex items-center justify-center rounded-full bg-slate-100 text-slate-700 text-[11px] px-2 py-0.5 font-medium';

const TECH_ONLY = new Set([
  'c', 'c++', 'java', 'kotlin', 'python', 'javascript', 'typescript', 'node', 'node.js',
  'express', 'spring', 'springboot', 'react', 'next.js', 'angular', 'vue',
  'html', 'css', 'tailwind', 'bootstrap',
  'sql', 'mysql', 'postgres', 'mongodb', 'redis',
  'git', 'docker', 'kubernetes', 'aws', 'gcp', 'azure',
  'ci', 'cd', 'jenkins', 'linux', 'bash', 'rest', 'graphql',
  'ml', 'ai', 'nlp', 'pandas', 'numpy',
]);

const normalize = (s='') => s.toLowerCase().replace(/\s+/g, '').replace(/\.js$/,'');

export default function MatchDetails() {
  const { resumeId } = useParams();
  const { state } = useLocation();
  const job = state?.job;
  const { token } = useSelector((s) => s.auth);
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [roadmap, setRoadmap] = useState([]);
  const [aiText, setAiText] = useState('');
  const [loading, setLoading] = useState(true);
  const [improving, setImproving] = useState(false);
  const [error, setError] = useState(null);

  // Filter to technical gaps only
  const techOnly = useMemo(() => {
    if (!match?.missing_skills) return [];
    return match.missing_skills
      .map(s => normalize(s))
      .filter(s => TECH_ONLY.has(s))
      .slice(0, 12);
  }, [match]);

  useEffect(() => {
    if (!job) {
      setError('Job data missing. Please go back.');
      setLoading(false);
      return;
    }
    const run = async () => {
      try {
        const { data } = await api.post(
          '/api/match',
          { resumeId, job },
          { headers: { Authorization: token } }
        );
        if (!data.match) throw new Error('Match data missing');
        setMatch(data.match);

        const gaps = (data.match?.missing_skills || [])
          .map(s => normalize(s))
          .filter(s => TECH_ONLY.has(s));

        if (gaps.length) {
          const roadmapRes = await api.post(
            '/api/roadmap',
            {
              // AI-free, focus plan: just send technical list + 4 weeks
              missingSkills: gaps,
              weeks: 4,
              noLinks: true,
            },
            { headers: { Authorization: token } }
          );
          setRoadmap(roadmapRes.data.roadmap || []);
        }
      } catch (e) {
        console.error('Match details error:', e);
        setError('Failed to load match details.');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [resumeId, job, token]);

  const onImprove = async () => {
    if (!job) return;
    setImproving(true);
    try {
      // Optional AI endpoint – returns plain text or bullets
      const { data } = await api.post(
        '/api/ai/improve-resume',
        {
          resumeId,
          job: {
            title: job.title,
            company: job.company,
            location: job.location,
            description: job.description || '',
            requirements: job.requirements || '',
          },
        },
        { headers: { Authorization: token } }
      );
      setAiText(data?.suggestions || 'No AI suggestions were generated.');
    } catch (e) {
      setAiText('No AI suggestions were generated.');
    } finally {
      setImproving(false);
    }
  };

  if (loading) return <p className="loading">Loading match details…</p>;
  if (error)
    return (
      <div className="error">
        <p>{error}</p>
        <button onClick={() => navigate(-1)} className="btn-back">
          ← Back
        </button>
      </div>
    );

  return (
    <div className="match-shell">
      {/* Header */}
      <header className="match-header">
        <div>
          <h1>{match.job_title}</h1>
          <p className="muted">
            {[match.company, match.location].filter(Boolean).join(' • ')}
          </p>
        </div>
        <div className="score-card">
          <div className="score-value">{(match.score * 100).toFixed(0)}%</div>
          <div className="score-label">Match</div>
        </div>
      </header>

      {/* Two-column body */}
      <div className="grid">
        {/* Left – skills */}
        <section className="card">
          <h3>Matching Skills</h3>
          <div className="chip-wrap">
            {(match.matching_skills || []).slice(0, 20).map((s) => (
              <span key={s} className={chip}>
                {s}
              </span>
            ))}
            {(match.matching_skills || []).length === 0 && (
              <p className="muted">None detected</p>
            )}
          </div>

          <div className="divider" />

          <h3>Missing Skills</h3>
          <div className="chip-wrap">
            {techOnly.length ? (
              techOnly.map((s) => (
                <span key={s} className={`${chip} bg-rose-100 text-rose-700`}>
                  {s}
                </span>
              ))
            ) : (
              <p className="muted">No gaps – you meet all technical asks!</p>
            )}
          </div>

          <button
            onClick={onImprove}
            className="btn-primary mt-4"
            disabled={improving}
          >
            {improving ? 'Thinking…' : 'Improve resume for this job'}
          </button>

          <div className="ai-box">
            <h4>AI Resume Suggestions</h4>
            <p className="ai-text">
              {aiText || 'Click the button to generate tailored improvements.'}
            </p>
          </div>
        </section>

        {/* Right – roadmap */}
        <section className="card">
          <h3>Targeted Learning Plan (4 weeks)</h3>
          {roadmap.length === 0 ? (
            <p className="muted">
              No structured plan generated (no technical gaps were found).
            </p>
          ) : (
            roadmap.map((item) => (
              <div key={item.skill} className="roadmap-block">
                <div className="roadmap-skill">{item.skill}</div>
                <ol className="roadmap-list">
                  {item.plan.map((wk) => (
                    <li key={wk.week}>
                      <strong>Week {wk.week}:</strong> {wk.summary}
                      {wk.checkpoints?.length ? (
                        <ul className="sublist">
                          {wk.checkpoints.map((c, i) => (
                            <li key={i}>• {c}</li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ol>
                {item.outcome && (
                  <p className="muted outcome">Outcome: {item.outcome}</p>
                )}
              </div>
            ))
          )}
        </section>
      </div>

      <div className="footer-actions">
        <button onClick={() => navigate(-1)} className="btn-ghost">
          ← Back to Jobs
        </button>
      </div>
    </div>
  );
}
