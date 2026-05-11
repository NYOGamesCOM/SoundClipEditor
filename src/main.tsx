import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/index.css";

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("React boundary caught:", error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{
          padding: 24,
          fontFamily: "ui-monospace, monospace",
          color: "#fca5a5",
          background: "#0f1115",
          height: "100vh",
          overflow: "auto",
        }}>
          <h2 style={{ color: "#ef4444" }}>App crashed on mount</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>{String(this.state.error?.stack ?? this.state.error)}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

window.addEventListener("error", (e) => {
  console.error("window error:", e.error ?? e.message, e);
  const root = document.getElementById("root");
  if (root && !root.firstChild) {
    root.innerHTML = `<div style="padding:24px;color:#fca5a5;background:#0f1115;height:100vh;font-family:monospace;overflow:auto;"><h2 style="color:#ef4444">Top-level error before React mounted</h2><pre style="white-space:pre-wrap">${String(e.error?.stack ?? e.message)}</pre></div>`;
  }
});
window.addEventListener("unhandledrejection", (e) => {
  console.error("unhandled promise rejection:", e.reason);
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
