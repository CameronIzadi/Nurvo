// Type declarations for google-signin-stub
export interface GoogleSignInResponse {
  idToken?: string;
  user?: {
    name?: string;
    email?: string;
    id?: string;
  };
}

export interface GoogleSignIn {
  configure: (options: { iosClientId?: string; androidClientId?: string }) => Promise<void>;
  signIn: () => Promise<GoogleSignInResponse>;
  signOut: () => Promise<void>;
  isSignedIn: () => Promise<boolean>;
  getCurrentUser: () => Promise<any>;
}

export const GoogleSignIn: GoogleSignIn;
