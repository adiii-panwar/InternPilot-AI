import React, { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function AuthPage({
  mode,
  configured,
  recovery = false,
  initialError = "",
  onSignIn,
  onSignUp,
  onRequestReset,
  onUpdatePassword,
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState("");
  const isSignup = mode === "signup";
  const isReset = mode === "reset";
  const isRecovery = isReset && recovery;

  useEffect(() => {
    setError(initialError);
    setMessage("");
    setPassword("");
  }, [initialError, mode, recovery]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      let result;
      if (isSignup) result = await onSignUp({ name, email, password });
      else if (isRecovery) result = await onUpdatePassword({ password });
      else if (isReset) result = await onRequestReset({ email });
      else result = await onSignIn({ email, password });
      if (result?.message) setMessage(result.message);
    } catch (submitError) {
      setError(submitError?.message || "The request could not be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const heading = isRecovery
    ? "Choose a new password"
    : isReset
      ? "Reset your password"
      : isSignup
        ? "Create your account"
        : "Welcome back";

  return (
    <div className="auth card">
      <span className="eyebrow">WELCOME TO INTERNPILOT</span>
      <h1>{heading}</h1>
      <p>
        {isRecovery
          ? "Choose a new password for your account."
          : isReset
            ? "We’ll email you a secure password reset link."
            : isSignup
              ? "Create a student account to save your progress."
              : "Sign in to continue to your workspace."}
      </p>
      {!configured && (
        <p role="status">
          Supabase is not configured. Add the project URL and publishable key to your local environment to use account access. Demo mode remains available separately.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <form onSubmit={submit}>
        {isSignup && (
          <input
            required
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Full name"
            aria-label="Full name"
          />
        )}
        {!isRecovery && (
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            aria-label="Email"
          />
        )}
        {(!isReset || isRecovery) && (
          <input
            required
            minLength={isSignup || isRecovery ? 8 : undefined}
            type="password"
            autoComplete={isSignup ? "new-password" : isRecovery ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={isRecovery ? "New password (at least 8 characters)" : isSignup ? "Password (at least 8 characters)" : "Password"}
            aria-label={isRecovery ? "New password" : "Password"}
          />
        )}
        <button className="primary" type="submit" disabled={!configured || busy}>
          {busy ? "Please wait…" : isRecovery ? "Update password" : isReset ? "Send reset link" : isSignup ? "Create account" : "Log in"}
          {!busy && <ArrowUpRight size={16} />}
        </button>
      </form>
      {!isReset && !isSignup && <Link to="/reset-password">Forgot password?</Link>}
      {isReset ? (
        <p><Link to="/login">Back to login</Link></p>
      ) : (
        <p>
          {isSignup ? "Already have an account? " : "New to InternPilot? "}
          <Link to={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Create an account"}</Link>
        </p>
      )}
      <p>Want to explore first? <Link to="/">Return to the demo landing page</Link>.</p>
    </div>
  );
}
