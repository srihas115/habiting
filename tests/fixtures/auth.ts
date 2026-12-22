// Synthetic local test identities only; never a real Google credential.
export const testAuth = {
  APP_ENV: "local",
  APP_ORIGIN: "http://127.0.0.1:3000",
  NEXTAUTH_URL: "http://127.0.0.1:3000",
  NEXTAUTH_SECRET: "synthetic-browser-session-secret-at-least-32-characters",
  GOOGLE_CLIENT_ID: "1234567890-syntheticclientid01.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "synthetic-google-client-secret",
  HABITING_DATABASE_URL: "",
};
