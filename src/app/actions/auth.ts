"use server";

import { redirect } from "next/navigation";
import { createSession, deleteSession } from "@/server/auth/session";
import { verifyAgainstDummy, verifyPassword } from "@/server/auth/password";
import {
  EmailTakenError,
  clearLoginFailures,
  createUser,
  findUserByEmail,
  isLockedOut,
  recordLoginFailure,
} from "@/server/users";
import { safeRedirectPath, validateEmail, validateName, validatePassword } from "@/lib/validation";

export interface AuthFormState {
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password", string>>;
  /** Echoed back so the form keeps what the user typed (never the password) */
  values?: { name?: string; email?: string };
}

const field = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
};

export async function signIn(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = field(form, "email").trim();
  const password = field(form, "password");
  const next = safeRedirectPath(form.get("next"));
  const values = { email };

  const emailError = validateEmail(email);
  if (emailError || !password) {
    return {
      values,
      fieldErrors: {
        ...(emailError && { email: emailError }),
        ...(!password && { password: "Enter your password" }),
      },
    };
  }

  if (await isLockedOut(email)) {
    return { values, error: "Too many failed attempts. Please wait 15 minutes and try again." };
  }

  const user = await findUserByEmail(email);
  const valid = user ? await verifyPassword(password, user.passwordHash) : await verifyAgainstDummy(password);
  if (!user || !valid) {
    await recordLoginFailure(email);
    return { values, error: "Incorrect email or password." };
  }

  await clearLoginFailures(email);
  await createSession(user.id);
  redirect(user.role === "pharmacist" && next === "/" ? "/pharmacist" : next);
}

export async function signUp(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const name = field(form, "name").trim();
  const email = field(form, "email").trim();
  const password = field(form, "password");
  const next = safeRedirectPath(form.get("next"));
  const values = { name, email };

  const fieldErrors = {
    ...(validateName(name) && { name: validateName(name)! }),
    ...(validateEmail(email) && { email: validateEmail(email)! }),
    ...(validatePassword(password) && { password: validatePassword(password)! }),
  };
  if (Object.keys(fieldErrors).length > 0) return { values, fieldErrors };

  let userId: string;
  try {
    userId = await createUser({ name, email, password });
  } catch (error) {
    if (error instanceof EmailTakenError) {
      return { values, fieldErrors: { email: "An account with this email already exists. Sign in instead." } };
    }
    throw error;
  }

  await createSession(userId);
  redirect(next);
}

export async function signOut(): Promise<void> {
  await deleteSession();
  redirect("/");
}
