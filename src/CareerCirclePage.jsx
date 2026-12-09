import React, { memo, useMemo } from "react";
import { ArrowUpRight, Check, Search, Sparkles, Users } from "lucide-react";
import { friends as demoFriends } from "./data";

function CareerCirclePage({
  query,
  setQuery,
  profile,
  friends = demoFriends,
  isDemo = true,
  connections,
  incomingRequests = [],
  outgoingRequests = [],
  onConnect,
  updates,
  likes,
  onToggleLike,
  post,
  setPost,
  onPost,
}) {
  const filteredFriends = useMemo(
    () => friends.filter((friend) =>
      (friend.name + friend.username).toLowerCase().includes(query.toLowerCase()),
    ),
    [friends, query],
  );
  const activity = useMemo(
    () => isDemo ? [...updates, ...demoFriends.map((friend) => ({
      id: `f${friend.id}`,
      userName: friend.name,
      text: `${friend.name} is learning ${friend.skills[0]}`,
    }))] : updates,
    [isDemo, updates],
  );

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">GROWING IS BETTER TOGETHER</span>
        <h1>Career Circle</h1>
        <p>{isDemo ? "Connect with fictional demo students." : "Connect with students on a similar career path."} Private applications are never shared.</p>
      </div>
      <label className="circle-search">
        <Search size={17} />
        <input
          aria-label="Search students"
          placeholder="Search students"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="grid circle-grid">
        {filteredFriends.map((friend, index) => {
          const connected = connections.includes(friend.id);
          const incoming = incomingRequests.find((request) => request.from_user_id === friend.id);
          const outgoing = outgoingRequests.find((request) => request.to_user_id === friend.id);
          const shared = friend.skills.filter((skill) =>
            profile.skills.some((item) => item.toLowerCase() === skill.toLowerCase()),
          ).length;
          return (
            <article className="card person-card" key={friend.id}>
                <div className="person-cover">
                  <span className="person-orbit" />
                  <span className={`avatar person-avatar person-${index % 5}`}>{friend.name[0]}</span>
                  <span className="online-dot" />
                </div>
                <div className="person-info">
                  <span className="eyebrow">{isDemo ? "DEMO STUDENT" : "STUDENT"}</span>
                  <h3>{friend.name}</h3>
                  <small>@{friend.username}</small>
                  <p>Pursuing {friend.field}</p>
                  <div className="chips">{friend.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
                  <div className={`compatibility-badge ${shared ? "compatible" : ""}`}>
                    <Sparkles size={13} />
                    {shared ? `${shared} shared career interest${shared > 1 ? "s" : ""}` : "Career paths aligned"}
                  </div>
                  <button
                    className={connected || outgoing ? "connected-button" : "primary"}
                    onClick={() => onConnect(friend.id)}
                  >
                    {connected
                      ? <><Check size={15} /> Connected</>
                      : incoming
                        ? <><Users size={15} /> Accept request</>
                        : outgoing
                          ? "Request sent"
                          : <><Users size={15} /> {isDemo ? "Add demo friend" : "Connect"}</>}
                  </button>
                </div>
            </article>
          );
        })}
      </div>
      {!filteredFriends.length && (
        <div className="empty-state card">
          <h2>No students found</h2>
          <p>Try a different name or username.</p>
          <button onClick={() => setQuery("")}>Clear search</button>
        </div>
      )}
      <div className="section-title">
        <div><span className="eyebrow">FROM YOUR COMMUNITY</span><h2>Career activity</h2></div>
      </div>
      <form
        className="post-form"
        onSubmit={async (event) => {
          event.preventDefault();
          if (post.trim()) {
            const posted = await onPost(post.trim());
            if (posted) setPost("");
          }
        }}
      >
        <input
          aria-label="Share a career update"
          value={post}
          onChange={(event) => setPost(event.target.value)}
          placeholder="Share a career update with your circle…"
        />
        <button className="primary" type="submit">Post update <ArrowUpRight size={15} /></button>
      </form>
      <div className="activity-feed">
        {activity.map((item) => (
          <article className="card activity-card" key={item.id}>
            <span className="activity-icon"><Sparkles size={15} /></span>
            <div>
              <p>{item.userName ? <><b>{item.userName}</b> {item.text}</> : item.text}</p>
              <button
                className={likes.includes(item.id) ? "like-button liked" : "like-button"}
                aria-pressed={likes.includes(item.id)}
                onClick={() => onToggleLike(item.id)}
              >
                {likes.includes(item.id) ? "♥ Liked" : "♡ Like"}
              </button>
            </div>
          </article>
        ))}
        {!activity.length && <div className="empty-state card"><h2>No activity yet</h2><p>Share a career update or connect with a student to get started.</p></div>}
      </div>
    </>
  );
}

export default memo(CareerCirclePage);
