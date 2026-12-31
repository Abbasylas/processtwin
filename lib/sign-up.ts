import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  createAuthMiddleware,
} from "better-auth/api";
import { signJWT, verifyJWT } from "better-auth/crypto";
import { z } from "zod";
import { sendEmail } from "./email";
import { safeNext } from "./safe-next";

/** The header that carries the emailed token when the account is created. */
export const signUpHeader = "x-sign-up-token";

/** The address a sign-up link was sent to, or nothing if it is not valid. */
export async function verifiedEmail(token: string, secret: string) {
  const content = await verifyJWT<{ signUp?: unknown }>(token, secret);
  return typeof content?.signUp === "string" ? content.signUp : undefined;
}

/**
 * Nothing is stored until somebody opens the link sent to their address. The
 * name and password are chosen after that, so nobody can prepare an account
 * for an address they do not own.
 */
export const verifiedSignUp = () =>
  ({
    id: "verified-sign-up",
    endpoints: {
      requestSignUp: createAuthEndpoint(
        "/sign-up/request",
        {
          method: "POST",
          body: z.object({
            email: z.email("Enter a valid email address.").max(254),
            next: z.string().optional(),
          }),
        },
        async (ctx) => {
          const email = ctx.body.email.toLowerCase();
          const next = safeNext(ctx.body.next);
          const { origin } = new URL(ctx.context.baseURL);
          const known = await ctx.context.internalAdapter.findUserByEmail(email);
          const query = new URLSearchParams();
          if (next !== "/projects") query.set("next", next);
          if (known) query.set("email", email);
          else
            query.set(
              "token",
              await signJWT({ signUp: email }, ctx.context.secret, 60 * 60),
            );
          // The page says the same either way; only the inbox tells them apart.
          try {
            await sendEmail(
              known
                ? {
                    to: email,
                    subject: "You already have a ProcessTwin account",
                    text: "Someone tried to create an account with this email, but you already have one. Sign in instead. If it was not you, you can ignore this email.",
                    action: {
                      label: "Sign in",
                      url: origin + "/sign-in?" + query,
                    },
                  }
                : {
                    to: email,
                    subject: "Confirm your email for ProcessTwin",
                    text: "Use the link below within an hour to confirm this email and finish creating your account. If you did not ask for this, ignore this email and no account will be created.",
                    action: {
                      label: "Confirm my email",
                      url: origin + "/sign-up/finish?" + query,
                    },
                  },
            );
          } catch (error) {
            ctx.context.logger.error("A sign-up email could not be sent", error);
            throw new APIError("BAD_GATEWAY", {
              message:
                "We couldn’t send an email to that address. Check it, then try again.",
            });
          }
          return ctx.json({ status: true });
        },
      ),
    },
    hooks: {
      before: [
        {
          matcher: (context) => context.path === "/sign-up/email",
          handler: createAuthMiddleware(async (ctx) => {
            const email = await verifiedEmail(
              ctx.headers?.get(signUpHeader) ?? "",
              ctx.context.secret,
            );
            if (!email || email !== String(ctx.body?.email).toLowerCase())
              throw new APIError("FORBIDDEN", {
                message: "Confirm your email first. Your link may have expired.",
              });
          }),
        },
      ],
    },
    rateLimit: [
      {
        pathMatcher: (path) => path === "/sign-up/request",
        window: 60 * 60,
        max: 20,
      },
    ],
  }) satisfies BetterAuthPlugin;
