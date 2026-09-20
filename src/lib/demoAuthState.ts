/**
 * DEMO ONLY: Frontend authentication state for testing the 
 * Staff First-Time Setup, Login, and Forgot Password flows 
 * without a real backend or persistent server storage.
 * 
 * Do NOT use in production. 
 */

const SETUP_KEY = 'staffSetupCompleted';
const USERNAME_KEY = 'staffRegisteredUsername';
const EMAIL_KEY = 'staffRegisteredEmail';
const PASSWORD_KEY = 'staffRegisteredPassword';

export const isSetupComplete = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(SETUP_KEY) === "true";
};

export const completeSetup = (email: string, username: string, password: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(SETUP_KEY, "true");
    localStorage.setItem(EMAIL_KEY, email.trim().toLowerCase());
    localStorage.setItem(USERNAME_KEY, username.trim());
    localStorage.setItem(PASSWORD_KEY, password);
  }
};

export const verifyLogin = (identifier: string, password: string): boolean => {
  if (!isSetupComplete()) return false;
  if (typeof window === 'undefined') return false;
  
  const storedEmail = localStorage.getItem(EMAIL_KEY) || "";
  const storedUsername = (localStorage.getItem(USERNAME_KEY) || "").toLowerCase();
  const storedPassword = localStorage.getItem(PASSWORD_KEY) || "";
  
  const normalizedId = identifier.trim().toLowerCase();
  const isEmailMatch = storedEmail === normalizedId;
  const isUsernameMatch = storedUsername === normalizedId;
  
  return (isEmailMatch || isUsernameMatch) && storedPassword === password;
};

export const verifyEmailForReset = (email: string): boolean => {
  if (!isSetupComplete()) return false;
  if (typeof window === 'undefined') return false;
  
  const storedEmail = localStorage.getItem(EMAIL_KEY) || "";
  return storedEmail === email.trim().toLowerCase();
};

export const updatePassword = (newPassword: string) => {
  if (isSetupComplete() && typeof window !== 'undefined') {
    localStorage.setItem(PASSWORD_KEY, newPassword);
  }
};

// Kept for backward compatibility with existing Forgot Password if needed
export function setDemoPassword(newPassword: string) {
  updatePassword(newPassword);
}
