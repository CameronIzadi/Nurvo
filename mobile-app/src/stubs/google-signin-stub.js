"use strict";

// Stub for @novastera-oss/rn-google-signin
// Used when running in Expo Go where native TurboModules aren't available
// Metro redirects all imports of the real module to this file

const GoogleSignIn = {
  configure: async (options) => {
    console.log('GoogleSignIn stub: configure called (native module not available in Expo Go)');
    return Promise.resolve();
  },
  signIn: async () => {
    return Promise.reject(
      new Error('Google Sign-In requires a development build. Please run with "npx expo run:ios" or "npx expo run:android".')
    );
  },
  signOut: async () => {
    return Promise.resolve();
  },
  isSignedIn: async () => {
    return false;
  },
  getCurrentUser: async () => {
    return null;
  },
};

// Named export for: import { GoogleSignIn } from '...'
// and for: import * as Module from '...' then Module.GoogleSignIn
Object.defineProperty(exports, 'GoogleSignIn', {
  enumerable: true,
  get: function() {
    return GoogleSignIn;
  }
});
