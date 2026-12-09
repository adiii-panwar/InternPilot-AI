import React, { memo } from "react";
import { ArrowUpRight, Bookmark } from "lucide-react";
import { Link } from "react-router-dom";
import { match } from "./data";

function MatchRing({ value }) {
  return (
    <span
      className="match-ring"
      role="img"
      aria-label={`${value}% skill compatibility`}
    >
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <circle className="ring-track" cx="21" cy="21" r="17" />
        <circle
          className="ring-progress"
          cx="21"
          cy="21"
          r="17"
          pathLength="100"
          strokeDasharray={`${value} 100`}
        />
      </svg>
      <b>{value}%</b>
    </span>
  );
}

function InternshipCard({ role, profile, saved, onSave, onShare }) {
  const compatibility = match(role, profile.skills);
  const percent = Number.isFinite(compatibility.percent) ? compatibility.percent : 0;
  const isSaved = saved.has(role.id);

  return (
    <article
      className="card role"
    >
      <div className="between role-topline">
        <span className="logoTile">{role.company.slice(0, 2)}</span>
        <button
          aria-label={isSaved ? "Remove bookmark" : "Bookmark role"}
          aria-pressed={isSaved}
          onClick={() => onSave(role.id)}
          className={isSaved ? "active bookmark-button" : "bookmark-button"}
        >
          <Bookmark size={18} fill={isSaved ? "currentColor" : "none"} />
        </button>
      </div>
      <small className="eyebrow">{role.is_fictional === false ? "REAL OPPORTUNITY" : "FICTIONAL SAMPLE"}</small>
      <h3>{role.title}</h3>
      <p>{role.company}</p>
      <div className="chips">
        <span>{role.mode}</span>
        <span>{role.location}</span>
        {role.eligible_years.includes(1) && <span>First year</span>}
      </div>
      <div className="chips">
        {role.required_skills.map((skill) => <span key={skill}>{skill}</span>)}
      </div>
      <div className="between match-line">
        <strong className="green">
          <MatchRing value={percent} /> skill match
        </strong>
        <small>{role.deadline}</small>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label="Skill match"
        aria-valuenow={percent}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="between role-actions">
        <Link className="primary" to={`/app/role/${role.id}`}>
          View details <ArrowUpRight size={15} />
        </Link>
        <button onClick={() => onShare(role)}>Share</button>
      </div>
    </article>
  );
}

export default memo(InternshipCard);
