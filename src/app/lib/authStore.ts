import { cookies } from 'next/headers';

// ============================================================
// BELLA CIAO SEAFOOODS — ADMIN AUTHENTICATION STORE
// Stores admin username, password hash, and active session tokens
// ============================================================

export interface AdminCredentials {
  username: string;
  passwordHash: string; // Plain/hash representation for security
}

class AuthStore {
  private username: string = 'admin';
  private passwordHash: string = 'adminpassword123';
  private activeSessions: Set<string> = new Set();

  getAdminUsername(): string {
    return this.username;
  }

  verifyPassword(inputPassword: string): boolean {
    return inputPassword === this.passwordHash;
  }

  verifyCredentials(usernameInput: string, passwordInput: string): boolean {
    return usernameInput === this.username && passwordInput === this.passwordHash;
  }

  updateCredentials(currentPassword: string, newUsername?: string, newPassword?: string): { success: boolean; error?: string } {
    if (currentPassword !== this.passwordHash) {
      return { success: false, error: 'Current password is incorrect.' };
    }

    if (newUsername && newUsername.trim().length < 3) {
      return { success: false, error: 'Username must be at least 3 characters long.' };
    }

    if (newPassword && newPassword.trim().length < 6) {
      return { success: false, error: 'New password must be at least 6 characters long.' };
    }

    if (newUsername) {
      this.username = newUsername.trim();
    }
    if (newPassword) {
      this.passwordHash = newPassword.trim();
    }

    return { success: true };
  }

  createSession(): string {
    const token = `session_${Date.now()}_${Math.random().toString(36).substring(2)}`;
    this.activeSessions.add(token);
    return token;
  }

  isValidSession(token: string | undefined | null): boolean {
    if (!token) return false;
    return this.activeSessions.has(token);
  }

  destroySession(token: string): boolean {
    return this.activeSessions.delete(token);
  }
}

const globalForAuth = globalThis as unknown as { adminAuthStore: AuthStore };

export const authStore = globalForAuth.adminAuthStore || new AuthStore();

if (process.env.NODE_ENV !== 'production') globalForAuth.adminAuthStore = authStore;

