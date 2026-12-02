// Firebase project settings for login and editing (see README, "Admin mode: setup").
// Copy the values from Firebase console > Project settings > Your apps > Web app.
// These values are public by design; security comes from the rules in firebase/*.rules.
// While projectId is empty, the "Log in" button explains that login is not set up yet.
export default {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  appId: '',
  // reCAPTCHA v3 site key for Firebase App Check (README, "Security"). Public by design.
  appCheckSiteKey: '',
  // Local emulator tests only. Email/password sign-in stays disabled in the Firebase project.
  allowPasswordLogin: false,
  useEmulators: false
};
