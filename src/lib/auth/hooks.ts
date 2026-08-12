'use client';

import { useAuthContext } from './context';

/**
 * Returns the current auth state: user, session, isLoading, signOut.
 * Must be used within an AuthProvider.
 */
export function useAuth() {
  return useAuthContext();
}

/**
 * Returns the current authenticated user, or null if not logged in.
 * Prefer this over useAuth() when you only need the user object.
 */
export function useCurrentUser() {
  const { user } = useAuthContext();
  return user;
}
