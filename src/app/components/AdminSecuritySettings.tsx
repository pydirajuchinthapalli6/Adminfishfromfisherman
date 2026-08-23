"use client";

import React, { useState } from "react";
import { X, KeyRound, UserCheck, ShieldCheck, CheckCircle2, AlertCircle, Eye, EyeOff, LogOut } from "lucide-react";

interface AdminSecuritySettingsProps {
  currentUsername: string;
  onClose: () => void;
  onCredentialsUpdated: (newUsername: string) => void;
  onLogout?: () => void;
}

export default function AdminSecuritySettings({
  currentUsername,
  onClose,
  onCredentialsUpdated,
  onLogout,
}: AdminSecuritySettingsProps) {
  const [newUsername, setNewUsername] = useState(currentUsername);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError("Please enter your current password to authorize changes.");
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newUsername: newUsername !== currentUsername ? newUsername : undefined,
          newPassword: newPassword ? newPassword : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to update security credentials.");
      } else {
        setSuccess("Admin credentials updated successfully!");
        onCredentialsUpdated(data.username);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => {
          onClose();
        }, 1500);
      }
    } catch {
      setError("Network error while updating credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="security-modal-overlay">
      <div className="security-glass-modal">
        <div className="security-modal-header">
          <div className="security-header-title">
            <ShieldCheck size={20} className="security-header-icon" />
            <h3>SECURITY &amp; LOGIN CREDENTIALS</h3>
          </div>
          <button onClick={onClose} className="security-close-btn">
            <X size={20} />
          </button>
        </div>

        <p className="security-modal-subtitle">
          Update your Admin Username and Password below, or sign out of your admin session.
        </p>

        {error && (
          <div className="login-error-alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="security-success-alert">
            <CheckCircle2 size={18} />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="security-form">
          <div className="login-field-group">
            <label className="login-label">Admin Username</label>
            <div className="login-input-wrapper">
              <UserCheck size={18} className="login-input-icon" />
              <input
                type="text"
                className="login-input"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="Enter new username"
                required
              />
            </div>
          </div>

          <div className="login-field-group">
            <label className="login-label">Current Password (Required)</label>
            <div className="login-input-wrapper">
              <KeyRound size={18} className="login-input-icon" />
              <input
                type={showCurrentPassword ? "text" : "password"}
                className="login-input"
                placeholder="Enter current password to verify"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                tabIndex={-1}
              >
                {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="login-field-group">
            <label className="login-label">New Password (Leave blank to keep unchanged)</label>
            <div className="login-input-wrapper">
              <KeyRound size={18} className="login-input-icon" />
              <input
                type={showNewPassword ? "text" : "password"}
                className="login-input"
                placeholder="Enter new password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowNewPassword(!showNewPassword)}
                tabIndex={-1}
              >
                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {newPassword.length > 0 && (
            <div className="login-field-group">
              <label className="login-label">Confirm New Password</label>
              <div className="login-input-wrapper">
                <KeyRound size={18} className="login-input-icon" />
                <input
                  type={showNewPassword ? "text" : "password"}
                  className="login-input"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="security-modal-footer">
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="security-modal-logout-btn"
                title="Log out of Admin Portal"
              >
                <LogOut size={16} />
                <span>Log Out</span>
              </button>
            )}

            <div className="security-modal-actions">
              <button type="button" onClick={onClose} className="security-cancel-btn">
                Cancel
              </button>
              <button type="submit" className="security-save-btn" disabled={loading}>
                {loading ? "Updating..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
