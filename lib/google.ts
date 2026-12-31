const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

/** Set only when both values exist; without them the button is not shown. */
export const googleKeys =
  clientId && clientSecret ? { clientId, clientSecret } : undefined;
export const googleEnabled = !!googleKeys;

const problems: Record<string, string> = {
  account_not_linked:
    "This email already has a password here. Sign in with it once and Google will be connected.",
  email_not_verified:
    "Google has not confirmed that account’s email. Create an account with your email instead.",
  access_denied: "Google sign-in was cancelled.",
  email_does_not_match:
    "That Google account uses a different email. Choose the one with the same address.",
  account_already_linked_to_different_user:
    "That Google account already belongs to another account here.",
};
/** Explains the ?error= code left by a failed return from Google. */
export const googleProblem = (code: string | string[] | undefined) =>
  typeof code === "string"
    ? (problems[code] ?? "Google sign-in did not work. Please try again.")
    : undefined;
