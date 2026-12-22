/**
 * DEMO ONLY: Frontend authentication state for testing the 
 * Staff First-Time Setup, Login, and Forgot Password flows.
 */

const ACCOUNT_KEY = 'qmenu_demo_staff_account';

export const isSetupComplete = (): boolean => {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem(ACCOUNT_KEY);
};

export const completeSetup = (email: string, username: string, password: string) => {
  if (typeof window !== 'undefined') {
    const account = {
      email: email.trim().toLowerCase(),
      username: username.trim().toLowerCase(),
      password: password,
      setupCompleted: true
    };
    
    // Save as a single object to ensure atomic state and one source of truth
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
    
    // Clean up old fragmented keys if they exist
    localStorage.removeItem('staffSetupCompleted');
    localStorage.removeItem('staffRegisteredEmail');
    localStorage.removeItem('staffRegisteredUsername');
    localStorage.removeItem('staffRegisteredPassword');
  }
};

// Internal helper to guarantee Login and Forgot Password use the EXACT same lookup
const getStaffAccount = () => {
  if (typeof window === 'undefined') return null;
  
  // 1. Try to load the unified account object
  const data = localStorage.getItem(ACCOUNT_KEY);
  if (data) {
    try {
      return JSON.parse(data);
    } catch {
      // JSON parse failed, fall back to migration below
    }
  }
  
  // 2. MIGRATION: If old fragmented keys exist from before the refactor, 
  // migrate them into the unified account object automatically.
  const oldSetup = localStorage.getItem('staffSetupCompleted');
  if (oldSetup === "true") {
    const migratedAccount = {
      email: (localStorage.getItem('staffRegisteredEmail') || "").trim().toLowerCase(),
      username: (localStorage.getItem('staffRegisteredUsername') || "").trim().toLowerCase(),
      password: localStorage.getItem('staffRegisteredPassword') || "",
      setupCompleted: true
    };
    
    // Save to the new format so it's consistent moving forward
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(migratedAccount));
    
    // Do NOT delete the old keys to prevent breaking any other Member's edge cases,
    // as per user request to not silently delete existing registered data.
    return migratedAccount;
  }

  return null;
};

export const verifyLogin = (identifier: string, password: string): boolean => {
  const account = getStaffAccount();
  if (!account || !account.setupCompleted) return false;
  
  const normalizedId = identifier.trim().toLowerCase();
  const isEmailMatch = account.email === normalizedId;
  const isUsernameMatch = account.username === normalizedId;
  
  return (isEmailMatch || isUsernameMatch) && account.password === password;
};

export const verifyEmailForReset = (identifier: string): boolean => {
  const normalizedId = identifier.trim().toLowerCase();
  
  // FIXED FALLBACK: Always allow adminportal@gmail.com for Forgot Password
  if (normalizedId === 'adminportal@gmail.com') {
    // Seed the account if it doesn't exist so updatePassword can save the new password
    const account = getStaffAccount();
    if (!account && typeof window !== 'undefined') {
      const seedAccount = {
        email: 'adminportal@gmail.com',
        username: 'adminportal',
        password: 'admin123',
        setupCompleted: true
      };
      localStorage.setItem(ACCOUNT_KEY, JSON.stringify(seedAccount));
    }
    return true;
  }

  const account = getStaffAccount();
  if (!account || !account.setupCompleted) return false;
  
  const isEmailMatch = account.email === normalizedId;
  const isUsernameMatch = account.username === normalizedId;
  
  return isEmailMatch || isUsernameMatch;
};

export const updatePassword = (newPassword: string) => {
  const account = getStaffAccount();
  if (account && typeof window !== 'undefined') {
    account.password = newPassword;
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
  }
};

// Kept for backward compatibility with existing Forgot Password if needed
export function setDemoPassword(newPassword: string) {
  updatePassword(newPassword);
}

