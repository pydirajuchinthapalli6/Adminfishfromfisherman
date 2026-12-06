"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Lock, User, Eye, EyeOff, ShieldCheck, AlertCircle } from "lucide-react";

interface AdminLoginModalProps {
  onLoginSuccess: (username: string) => void;
}

export default function AdminLoginModal({ onLoginSuccess }: AdminLoginModalProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Invalid login credentials. Please try again.");
      } else {
        onLoginSuccess(data.username);
      }
    } catch {
      setError("Network error. Failed to reach auth server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-modal-overlay">
      <div className="login-glass-card">
        {/* Top Header Badge */}
        <div className="login-badge-container">
          <div className="login-badge">
            <ShieldCheck size={16} className="login-shield-icon" />
            <span>PORT AUTHORIZED PERSONNEL ONLY</span>
          </div>
        </div>

        {/* Brand Logo & Title */}
        <div className="login-logo-container">
          <div className="login-logo-glow">
            <Image
              src="/images/bella_ciao_circle.png"
              alt="Bella Ciao SeaFooods Logo"
              width={72}
              height={72}
              style={{ width: "100%", height: "100%", objectFit: "contain", borderRadius: "50%" }}
              priority
            />
          </div>
          <h2 className="login-title">BELLA CIAO SEAFOOODS</h2>
          <p className="login-subtitle">ADMIN CONTROL PORTAL LOG IN</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="login-error-alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="login-field-group">
            <label className="login-label">Username</label>
            <div className="login-input-wrapper">
              <User size={18} className="login-input-icon" />
              <input
                type="text"
                className="login-input"
                placeholder="Enter admin username..."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
          </div>

          <div className="login-field-group">
            <label className="login-label">Password</label>
            <div className="login-input-wrapper">
              <Lock size={18} className="login-input-icon" />
              <input
                type={showPassword ? "text" : "password"}
                className="login-input"
                placeholder="Enter password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="login-submit-btn"
            disabled={loading}
          >
            {loading ? (
              <span className="login-btn-spinner">Authenticating...</span>
            ) : (
              <span>Unlock Admin Panel</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
