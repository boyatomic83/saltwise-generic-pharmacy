"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleAlert, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { signIn, signUp, type AuthFormState } from "@/app/actions/auth";
import { PASSWORD_MIN_LENGTH, safeRedirectPath } from "@/lib/validation";

const inputClass = (invalid: boolean) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 sm:text-sm ${
    invalid
      ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
      : "border-slate-200 focus:border-teal-600 focus:ring-teal-600/15"
  }`;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 flex items-center gap-1 text-xs font-medium text-red-700">
      <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const next = safeRedirectPath(useSearchParams().get("next"));
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    mode === "login" ? signIn : signUp,
    {},
  );
  const [showPassword, setShowPassword] = useState(false);
  // Unique per instance: with Cache Components the previous page stays mounted (hidden),
  // so fixed ids would be duplicated when moving between /login and /signup.
  const uid = useId();
  const ids = {
    name: `${uid}-name`,
    email: `${uid}-email`,
    password: `${uid}-password`,
  };
  const errors = state.fieldErrors ?? {};
  const otherHref = `${mode === "login" ? "/signup" : "/login"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <form action={formAction} noValidate className="space-y-4">
      <input type="hidden" name="next" value={next} />

      {state.error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800 ring-1 ring-red-200">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}

      {mode === "signup" && (
        <div>
          <label htmlFor={ids.name} className="mb-1 block text-sm font-medium text-slate-700">
            Full name
          </label>
          <input
            id={ids.name}
            name="name"
            autoComplete="name"
            defaultValue={state.values?.name}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${ids.name}-error` : undefined}
            className={inputClass(Boolean(errors.name))}
          />
          <FieldError id={`${ids.name}-error`} message={errors.name} />
        </div>
      )}

      <div>
        <label htmlFor={ids.email} className="mb-1 block text-sm font-medium text-slate-700">
          Email
        </label>
        <input
          id={ids.email}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          defaultValue={state.values?.email}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? `${ids.email}-error` : undefined}
          className={inputClass(Boolean(errors.email))}
        />
        <FieldError id={`${ids.email}-error`} message={errors.email} />
      </div>

      <div>
        <label htmlFor={ids.password} className="mb-1 block text-sm font-medium text-slate-700">
          Password
        </label>
        <div className="relative">
          <input
            id={ids.password}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? `${ids.password}-error` : mode === "signup" ? `${ids.password}-hint` : undefined}
            className={`${inputClass(Boolean(errors.password))} pr-11`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:text-slate-700"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.password ? (
          <FieldError id={`${ids.password}-error`} message={errors.password} />
        ) : (
          mode === "signup" && (
            <p id={`${ids.password}-hint`} className="mt-1 text-xs text-slate-500">
              At least {PASSWORD_MIN_LENGTH} characters, with a letter and a number.
            </p>
          )
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-70"
      >
        {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
        {mode === "login" ? "Sign in" : "Create account"}
      </button>

      <p className="text-center text-sm text-slate-600">
        {mode === "login" ? "New to SaltWise? " : "Already have an account? "}
        <Link href={otherHref} className="font-semibold text-teal-700 underline-offset-4 hover:underline">
          {mode === "login" ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </form>
  );
}
