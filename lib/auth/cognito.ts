"use client";

import {
  AuthenticationDetails,
  CognitoUser,
  CognitoUserPool,
  CognitoUserSession,
  type CognitoUserAttribute,
} from "amazon-cognito-identity-js";

const userPoolId = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || "";
const clientId = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || "";

if (!userPoolId || !clientId) {
  console.warn(
    "Cognito env vars missing. Set NEXT_PUBLIC_COGNITO_USER_POOL_ID and NEXT_PUBLIC_COGNITO_CLIENT_ID.",
  );
}

const pool = new CognitoUserPool({
  UserPoolId: userPoolId,
  ClientId: clientId,
});

function userFor(email: string) {
  return new CognitoUser({ Username: email, Pool: pool });
}

export interface SessionTokens {
  idToken: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface NewPasswordRequiredChallenge {
  kind: "NEW_PASSWORD_REQUIRED";
  email: string;
  userAttributes: Record<string, string>;
}

export type SignInResult = { kind: "SIGNED_IN"; tokens: SessionTokens } | NewPasswordRequiredChallenge;

function tokensFromSession(session: CognitoUserSession): SessionTokens {
  return {
    idToken: session.getIdToken().getJwtToken(),
    accessToken: session.getAccessToken().getJwtToken(),
    refreshToken: session.getRefreshToken().getToken(),
    expiresAt: session.getIdToken().getExpiration() * 1000,
  };
}

export function signIn(email: string, password: string): Promise<SignInResult> {
  return new Promise((resolve, reject) => {
    const user = userFor(email);
    // Use USER_PASSWORD_AUTH instead of the default SRP flow.
    // SRP relies on BigInteger math via Function() which CSP commonly blocks
    // ("Content Security Policy of your site blocks the use of 'eval'").
    // USER_PASSWORD_AUTH ships the password over HTTPS to Cognito directly
    // and is enabled on our app client.
    user.setAuthenticationFlowType("USER_PASSWORD_AUTH");
    const auth = new AuthenticationDetails({ Username: email, Password: password });

    user.authenticateUser(auth, {
      onSuccess: (session) => resolve({ kind: "SIGNED_IN", tokens: tokensFromSession(session) }),
      onFailure: (err) => reject(err),
      newPasswordRequired: (userAttributes) => {
        const cleaned: Record<string, string> = {};
        for (const [key, value] of Object.entries(userAttributes || {})) {
          if (key === "email_verified" || key === "phone_number_verified") continue;
          if (typeof value === "string") cleaned[key] = value;
        }
        resolve({ kind: "NEW_PASSWORD_REQUIRED", email, userAttributes: cleaned });
      },
    });
  });
}

export function completeNewPassword(
  email: string,
  password: string,
  newPassword: string,
): Promise<SessionTokens> {
  return new Promise((resolve, reject) => {
    const user = userFor(email);
    user.setAuthenticationFlowType("USER_PASSWORD_AUTH");
    const auth = new AuthenticationDetails({ Username: email, Password: password });

    user.authenticateUser(auth, {
      onSuccess: (session) => resolve(tokensFromSession(session)),
      onFailure: (err) => reject(err),
      newPasswordRequired: () => {
        user.completeNewPasswordChallenge(
          newPassword,
          {},
          {
            onSuccess: (session) => resolve(tokensFromSession(session)),
            onFailure: (err) => reject(err),
          },
        );
      },
    });
  });
}

export function forgotPassword(email: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const user = userFor(email);
    user.forgotPassword({
      onSuccess: () => resolve(),
      onFailure: (err) => reject(err),
      inputVerificationCode: () => resolve(),
    });
  });
}

export function confirmForgotPassword(email: string, code: string, newPassword: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const user = userFor(email);
    user.confirmPassword(code, newPassword, {
      onSuccess: () => resolve(),
      onFailure: (err) => reject(err),
    });
  });
}

export function refreshSession(refreshToken: string, email: string): Promise<SessionTokens> {
  return new Promise((resolve, reject) => {
    const user = userFor(email);
    user.refreshSession(
      // RefreshToken type expects { getToken(): string }
      { getToken: () => refreshToken } as unknown as Parameters<CognitoUser["refreshSession"]>[0],
      (err, session) => {
        if (err || !session) {
          reject(err || new Error("No session"));
          return;
        }
        resolve(tokensFromSession(session));
      },
    );
  });
}

export function signOutLocal() {
  const user = pool.getCurrentUser();
  if (user) user.signOut();
}

export type { CognitoUserAttribute };
