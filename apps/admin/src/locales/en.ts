export const en = {
  app: {
    title: 'Admin',
    dashboard: 'Dashboard',
  },
  auth: {
    signIn: 'Sign in',
    signingIn: 'Signing in...',
    checkingSession: 'Checking session...',
    sessionCheckFailed: 'Unable to check your session. Please try signing in again.',
    signedInAs: (name: string, email: string) => `Signed in as ${name} (${email})`,
    signInFailed: 'Sign-in failed.',
    signInFailedWithStatus: (status: number) => `Sign-in failed (${status}).`,
    signOut: 'Sign out',
    signingOut: 'Signing out...',
    signOutFailed: 'Sign-out failed. Please try again.',
    googleNotConfigured: 'Google Sign-In is not configured.',
    googleUnavailable: 'Google Sign-In is unavailable.',
    googleLoadFailed: 'Unable to load Google Sign-In.',
  },
}
