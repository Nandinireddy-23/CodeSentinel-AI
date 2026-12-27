
import { useState } from "react";
import { signupUser, loginUser } from "./services/authService";

function Login() {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isSignup) {
        await signupUser(email, password);
      } else {
        await loginUser(email, password);
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#10131c",
      color: "#ffffff",
      fontFamily: "Arial, sans-serif",
      padding: "20px"
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: "400px",
          padding: "36px",
          borderRadius: "16px",
          background: "#1b2030",
          border: "1px solid #343b50",
          boxSizing: "border-box"
        }}
      >
        <h1 style={{ marginBottom: "8px" }}>
          CodeSentinel <span style={{ color: "#55d6be" }}>AI</span>
        </h1>

        <p style={{ color: "#aab2c5", marginBottom: "28px" }}>
          {isSignup
            ? "Create your developer account"
            : "Welcome back to your debugging workspace"}
        </p>

        <label>Email address</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          style={inputStyle}
        />

        <label>Password</label>
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 6 characters"
          style={inputStyle}
        />

        {error && (
          <p style={{ color: "#ff7777", fontSize: "13px" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "13px",
            marginTop: "16px",
            background: "#55d6be",
            color: "#10131c",
            border: "none",
            borderRadius: "8px",
            fontWeight: "bold",
            cursor: "pointer"
          }}
        >
          {loading
            ? "Please wait..."
            : isSignup
              ? "Create account"
              : "Sign in"}
        </button>

        <p style={{
          textAlign: "center",
          color: "#aab2c5",
          marginTop: "24px"
        }}>
          {isSignup
            ? "Already have an account?"
            : "New to CodeSentinel AI?"}

          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup);
              setError("");
            }}
            style={{
              background: "none",
              border: "none",
              color: "#55d6be",
              cursor: "pointer",
              marginLeft: "6px"
            }}
          >
            {isSignup ? "Sign in" : "Create account"}
          </button>
        </p>
      </form>
    </div>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: "12px",
  marginTop: "8px",
  marginBottom: "20px",
  borderRadius: "8px",
  border: "1px solid #454d63",
  background: "#111624",
  color: "#ffffff",
  outline: "none"
};

export default Login;
