import React from "react";

export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("InternPilot AI rendering error", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="fatal-screen" role="alert">
          <div>
            <span className="eyebrow">RECOVERING YOUR WORKSPACE</span>
            <h1>That view didn’t load.</h1>
            <p>Your saved workspace data is unchanged. Reload the app to try again.</p>
            <button className="primary" onClick={() => window.location.reload()}>
              Reload app
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
