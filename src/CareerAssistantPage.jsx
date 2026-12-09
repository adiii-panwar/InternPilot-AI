import React, { memo } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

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
        <p>Gemini-powered guidance personalized to your student profile.</p>
      </div>
      <section className="card assistant-panel">
        <div className="assistant-intro">
          <span className="assistant-orb"><Sparkles size={22} /></span>
          <div>
            <h2>How can I help you today?</h2>
            <p>Ask about internships, skills, resumes, or interview preparation. Sample internships are fictional, and AI suggestions should be verified.</p>
            <p className="assistant-disclosure">Your skills, interests, field of study, year, and prompts are processed by Gemini. Avoid sharing sensitive personal information.</p>
          </div>
        </div>
        <div className="suggestions">
          {suggestions.map((text) => (
            <button key={text} onClick={() => onAsk(text)} disabled={typing}>
              {text}<ArrowUpRight size={14} />
            </button>
          ))}
        </div>
        <div className="chat-history" aria-live="polite">
          {chat.map((item, index) => (
            <div className="chat-turn" key={item.id ?? `${index}-${item.q}`}>
              <p className="bubble user-bubble">{item.q}</p>
              {(item.a || item.error) && (
                <div className="assistant-answer">
                  <span className="assistant-mini"><Sparkles size={14} /></span>
                  {item.error ? (
                    <div className="assistant-markdown assistant-error" role="alert">
                      <p>{item.error}</p>
                      <button className="assistant-retry" onClick={() => onAsk(item.q)} disabled={typing}>Try again</button>
                    </div>
                  ) : (
                    <div className="assistant-markdown">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.a}</ReactMarkdown>
                    </div>
                  )}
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
            maxLength={1000}
            disabled={typing}
            placeholder={typing ? "Gemini is preparing a response…" : "Ask about your career…"}
          />
          <button className="primary" type="submit" disabled={typing || !message.trim()}>
            {typing ? "Thinking…" : "Ask"} <ArrowUpRight size={16} />
          </button>
        </form>
        <button className="clear-chat" onClick={onClear}>Clear conversation</button>
      </section>
    </>
  );
}

export default memo(CareerAssistantPage);
