import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins/organization";
import { db } from "../db";
import * as schema from "../db/schema";
import { sendEmail } from "./email";
import { googleKeys } from "./google";
import { accessControl, organizationRoles } from "./permissions";

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

if (process.env.BETTER_AUTH_SECRET?.startsWith("replace-with"))
  throw new Error("Set your own BETTER_AUTH_SECRET in .env first.");

/** Names appear in emails and on every page, so the server limits them too. */
async function checkNames(...names: unknown[]) {
  if (names.some((name) => typeof name === "string" && name.length > 80))
    throw new APIError("BAD_REQUEST", {
      message: "Use at most 80 characters for a name.",
    });
}

export const auth = betterAuth({
  appName: "ProcessTwin",
  baseURL,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  user: {
    additionalFields: {
      workspaceName: { type: "string", required: false, input: true },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your ProcessTwin password",
        text: "Someone asked to reset the password for this account. If it was you, use the link below within an hour. If not, you can ignore this email.",
        action: { label: "Choose a new password", url },
      });
    },
  },
  socialProviders: googleKeys && {
    google: {
      ...googleKeys,
      prompt: "select_account",
      mapProfileToUser: (profile) => ({
        name: (profile.name || profile.email.split("@")[0]).slice(0, 80),
      }),
    },
  },
  // Google only connects by itself when this app has verified the email too.
  // Otherwise somebody could sign up with your address first and end up
  // sharing your account. Unverified people sign in once and connect it.
  account: { updateAccountOnSignIn: false },
  onAPIError: { errorURL: baseURL + "/sign-in" },
  databaseHooks: {
    account: {
      create: {
        // Google is only used to sign in, so its tokens are never stored.
        before: async (account) => ({
          data: {
            ...account,
            accessToken: null,
            refreshToken: null,
            idToken: null,
          },
        }),
      },
    },
    user: {
      create: {
        before: (user) => checkNames(user.name, user.workspaceName),
      },
      update: {
        before: (user) => checkNames(user.name, user.workspaceName),
      },
    },
  },
  advanced: {
    backgroundTasks: {
      // Waiting for the email would show, by its delay, which accounts exist.
      handler: (task) => void task,
    },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 10 },
      "/request-password-reset": { window: 60, max: 5 },
      "/organization/invite-member": { window: 60, max: 20 },
    },
  },
  // These would let any member read pending invitation links and claim a
  // higher role. The Team page reads invitations on the server, owners only.
  disabledPaths: [
    "/organization/list-invitations",
    "/organization/get-full-organization",
  ],
  plugins: [
    organization({
      ac: accessControl,
      roles: organizationRoles,
      creatorRole: "owner",
      allowUserToCreateOrganization: false,
      disableOrganizationDeletion: true,
      cancelPendingInvitationsOnReInvite: true,
      organizationHooks: {
        beforeUpdateOrganization: ({ organization }) =>
          checkNames(organization.name),
      },
      sendInvitationEmail: async (invitation) => {
        await sendEmail({
          to: invitation.email,
          subject:
            "Join " + invitation.organization.name + " on ProcessTwin",
          text:
            invitation.inviter.user.name +
            " invited you to the " +
            invitation.organization.name +
            " workspace. Sign up or sign in with this email address to accept.",
          action: {
            label: "View invitation",
            url: baseURL + "/invite/" + invitation.id,
          },
        });
      },
    }),
    nextCookies(), // Must stay last so it sees every cookie.
  ],
});
