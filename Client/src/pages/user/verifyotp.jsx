import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import "./verifyOtp.css";

const API_BASE = "https://resort-booking-system-cizy.vercel.app/api/users";

function VerifyOtp() {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(60);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || "");
  const [manualEmail, setManualEmail] = useState("");

  const inputs = useRef([]);

  useEffect(() => {
    if (email && inputs.current[0]) {
      inputs.current[0].focus();
    }
  }, [email]);

  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (value, index) => {
    const clean = value.replace(/\D/g, "").slice(-1);
    const newOtp = [...otp];
    newOtp[index] = clean;
    setOtp(newOtp);
    setError("");

    if (clean && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
        inputs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputs.current[index + 1]?.focus();
    } else if (e.key === "Enter") {
      handleVerify();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;

    const newOtp = ["", "", "", "", "", ""];
    pasted.split("").forEach((char, idx) => {
      newOtp[idx] = char;
    });
    setOtp(newOtp);
    setError("");

    const focusIdx = Math.min(pasted.length, 5);
    inputs.current[focusIdx]?.focus();
  };

  const handleEmailContinue = (e) => {
    e.preventDefault();
    const trimmed = manualEmail.trim().toLowerCase();
    if (!trimmed.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      setError("Please enter a valid registered email address.");
      return;
    }
    setError("");
    setEmail(trimmed);
  };

  const handleVerify = async () => {
    const finalOtp = otp.join("");
    if (finalOtp.length < 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setError("");
    setMessage("");
    setVerifying(true);

    try {
      const res = await fetch(`${API_BASE}/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp: finalOtp }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage("Email verified successfully! Redirecting to sign in...");
        setTimeout(() => {
          navigate("/login", { state: { verifiedEmail: email } });
        }, 1500);
      } else {
        setError(data.message || "Invalid verification code.");
      }
    } catch {
      setError("Unable to reach server. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0 || resending || !email) return;

    setError("");
    setMessage("");
    setResending(true);

    try {
      const res = await fetch(`${API_BASE}/resend-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage("A new verification code has been sent to your email.");
        setOtp(["", "", "", "", "", ""]);
        setTimer(60);
        inputs.current[0]?.focus();
      } else {
        setError(data.message || "Could not resend code.");
      }
    } catch {
      setError("Unable to reach server. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const isOtpComplete = otp.every((digit) => digit !== "");

  return (
    <div className="otp-root">
      <div className="otp-orb otp-orb-1" />
      <div className="otp-orb otp-orb-2" />
      <div className="otp-orb otp-orb-3" />

      <div className="otp-card">
        <div className="otp-icon-badge" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <rect x="2" y="4" width="20" height="16" rx="2.5" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
        </div>

        <div className="otp-brand">H RESORT</div>

        {!email ? (
          <>
            <div className="otp-header">
              <h1>Verify Your Email</h1>
              <p>Enter the email address you registered with to continue.</p>
            </div>

            {error && <div className="otp-msg otp-msg-error">{error}</div>}

            <form onSubmit={handleEmailContinue} className="otp-email-form">
              <input
                type="email"
                placeholder="Email Address"
                value={manualEmail}
                onChange={(e) => {
                  setManualEmail(e.target.value);
                  setError("");
                }}
                className="otp-email-input"
              />
              <button type="submit" className="otp-verify-btn">
                Continue
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="otp-header">
              <h1>Verify Your Email</h1>
              <p>We sent a 6-digit verification code to</p>
              <span className="otp-email-pill">{email}</span>
            </div>

            {message && (
              <div className="otp-msg otp-msg-success">{message}</div>
            )}
            {error && <div className="otp-msg otp-msg-error">{error}</div>}

            <div className="otp-inputs" onPaste={handlePaste}>
              {otp.map((digit, index) => (
                <input
                  key={index}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  value={digit}
                  aria-label={`Digit ${index + 1}`}
                  className={digit ? "otp-digit-filled" : ""}
                  ref={(el) => (inputs.current[index] = el)}
                  onChange={(e) => handleChange(e.target.value, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                />
              ))}
            </div>

            <button
              className="otp-verify-btn"
              onClick={handleVerify}
              disabled={verifying || !isOtpComplete}
            >
              {verifying ? (
                <span className="otp-spinner" />
              ) : (
                <>
                  <span>Verify &amp; Continue</span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    style={{ width: 17, height: 17 }}
                  >
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </>
              )}
            </button>

            <div className="otp-resend-wrap">
              <span>Didn&apos;t receive the code? </span>
              <button
                type="button"
                className={
                  timer > 0 || resending
                    ? "otp-resend-btn disabled"
                    : "otp-resend-btn"
                }
                onClick={handleResend}
                disabled={timer > 0 || resending}
              >
                {resending
                  ? "Sending..."
                  : timer > 0
                    ? `Resend in ${timer}s`
                    : "Resend Code"}
              </button>
            </div>

            <p className="otp-hint">
              Tip: If you don&apos;t see the email in a minute, please check
              your <strong>Spam</strong> or <strong>Promotions</strong> folder
              and mark it as &ldquo;Not spam&rdquo;.
            </p>
          </>
        )}

        <div className="otp-footer-links">
          <Link to="/login">Back to Sign In</Link>
        </div>
      </div>
    </div>
  );
}

export default VerifyOtp;
