import React, { memo } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";

const suggestions = [
  "Which remote internships are available?",
  "What internships match my skills?",
  "What skills should I learn?",
];

function CareerAssistantPage({ chat, typing, onAsk, message, setMessage, onClear }) {
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">YOUR CAREER COPILOT</span>
        <h1>AI Career Assistant</h1>
        <p>Rule-based guidance based on your profile and available internships.</p>
      </div>
      <section className="card assistant-panel">
        <div className="assistant-intro">
          <span className="assistant-orb"><Sparkles size={22} /></span>
          <div>
            <h2>How can I help you today?</h2>
            <p>Explore the next step in your career journey.</p>
          </div>
        </div>
        <div className="suggestions">
          {suggestions.map((text) => (
            <button key={text} onClick={() => onAsk(text)}>
              {text}<ArrowUpRight size={14} />
            </button>
          ))}
        </div>
        <div className="chat-history" aria-live="polite">
          {chat.map((item, index) => (
            <div className="chat-turn" key={item.id ?? `${index}-${item.q}`}>
              <p className="bubble user-bubble">{item.q}</p>
              {item.a && (
                <div className="assistant-answer">
                  <span className="assistant-mini"><Sparkles size={14} /></span>
                  <p>{item.a}</p>
                </div>
              )}
            </div>
          ))}
          {typing && (
              <div className="typing-indicator" aria-label="Assistant is typing">
                <i /><i /><i />
              </div>
            )}
        </div>
        <form className="chat-form" onSubmit={(event) => { event.preventDefault(); onAsk(message); }}>
          <input
            aria-label="Ask the career assistant"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Ask about your career…"
          />
          <button className="primary" type="submit">Ask <ArrowUpRight size={16} /></button>
        </form>
        <button className="clear-chat" onClick={onClear}>Clear conversation</button>
      </section>
    </>
  );
}

export default memo(CareerAssistantPage);
