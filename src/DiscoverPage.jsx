import React, { memo, useMemo } from "react";
import { ArrowUpRight, Search, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { filterRoles, internships as demoInternships, match } from "./data";
import InternshipCard from "./InternshipCard";

function DiscoverPage({
  onlySaved = false,
  internships = demoInternships,
  query,
  setQuery,
  mode,
  setMode,
  year,
  setYear,
  sort,
  setSort,
  list,
  setList,
  profile,
  saved,
  onSave,
  onShare,
}) {
  const roles = useMemo(() => {
    const filtered = filterRoles(internships, query, mode, year);
    filtered.sort((a, b) => {
      if (sort === "match") {
        return match(b, profile.skills).percent - match(a, profile.skills).percent;
      }
      if (sort === "alpha") return a.title.localeCompare(b.title);
      if (sort === "recent") return b.id - a.id;
      return a.deadline.localeCompare(b.deadline);
    });
    return filtered.filter((role) => !onlySaved || saved.has(role.id));
  }, [internships, mode, onlySaved, profile.skills, query, saved, sort, year]);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">OPPORTUNITY RADAR</span>
          <h1>{onlySaved ? "Saved roles" : "Find your next opportunity"}</h1>
          <p>Explore opportunities for your career journey. Listings marked fictional are samples, not real openings.</p>
        </div>
      </div>
      <div className="toolbar">
        <label className="search-field">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label="Search internships"
            placeholder="Search roles, skills, companies…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select aria-label="Work mode" value={mode} onChange={(event) => setMode(event.target.value)}>
          <option value="">All work modes</option>
          {["Remote", "Hybrid", "On-site"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <select aria-label="Academic year" value={year} onChange={(event) => setYear(event.target.value)}>
          <option value="">All years</option>
          {[1, 2, 3, 4].map((item) => <option key={item} value={item}>Year {item}</option>)}
        </select>
        <select aria-label="Sort roles" value={sort} onChange={(event) => setSort(event.target.value)}>
          <option value="match">Best match</option>
          <option value="recent">Recently added</option>
          <option value="deadline">Deadline</option>
          <option value="alpha">Alphabetical</option>
        </select>
        <button aria-label="Clear filters" onClick={() => { setQuery(""); setMode(""); setYear(""); }}>
          Clear
        </button>
        <button aria-pressed={list} onClick={() => setList((value) => !value)}>
          {list ? "Grid" : "List"}
        </button>
      </div>
      <div className="between results-heading">
        <p>{roles.length} results</p>
        <span className="muted-label">MATCHED TO YOUR SKILLS</span>
      </div>
      <div className={list ? "stack" : "grid role-grid"}>
        {roles.map((role) => (
          <InternshipCard
            key={role.id}
            role={role}
            profile={profile}
            saved={saved}
            onSave={onSave}
            onShare={onShare}
          />
        ))}
      </div>
      {!roles.length && (
        <div className="empty-state card">
          <Sparkles /><h2>{onlySaved ? "No saved roles yet" : "No opportunities found"}</h2>
          <p>{onlySaved ? "Bookmark an opportunity to keep it in your shortlist." : "Try adjusting your filters to widen your search."}</p>
          {onlySaved
            ? <Link className="primary" to="/app/find">Browse internships <ArrowUpRight size={14} /></Link>
            : <button onClick={() => { setQuery(""); setMode(""); setYear(""); }}>Clear filters</button>}
        </div>
      )}
    </>
  );
}

export default memo(DiscoverPage);
