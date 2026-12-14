"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { createClient } from "@/lib/supabase/client";

const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const signUpSchema = z.object({
  displayName: z.string().trim().min(2, "Enter your name."),
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum(["buyer", "seller"]),
});

const phoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/, "Use international format, for example +919876543210."),
});

const otpSchema = z.object({
  token: z.string().trim().min(4, "Enter the code from your SMS."),
});

type SignInValues = z.infer<typeof signInSchema>;
type SignUpValues = z.infer<typeof signUpSchema>;
type PhoneValues = z.infer<typeof phoneSchema>;
type OtpValues = z.infer<typeof otpSchema>;

const inputClassName =
  "mt-2 w-full rounded-xl border border-stone-300 bg-white/80 px-4 py-3 text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10";
const buttonClassName =
  "inline-flex min-h-12 w-full items-center justify-center rounded-full bg-emerald-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function safeNextPath(path: string | null) {
  return path?.startsWith("/") && !path.startsWith("//") ? path : "/dashboard";
}

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [message, setMessage] = useState("");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: SignInValues) {
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword(values);
      if (error) {
        setMessage(error.message);
        return;
      }

      router.replace(safeNextPath(searchParams.get("next")));
      router.refresh();
    } catch (error) {
      setMessage(getErrorMessage(error));
    }
  }

  async function signInWithGoogle() {
    setMessage("");
    setIsGoogleLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = new URL("/auth/callback", window.location.origin);
      redirectTo.searchParams.set("next", safeNextPath(searchParams.get("next")));
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: redirectTo.toString() },
      });

      if (error) {
        setMessage(error.message);
        setIsGoogleLoading(false);
      }
    } catch (error) {
      setMessage(getErrorMessage(error));
      setIsGoogleLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <button
        className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-800 transition hover:border-stone-500 disabled:opacity-60"
        disabled={isGoogleLoading}
        onClick={signInWithGoogle}
        type="button"
      >
        <span aria-hidden="true" className="text-base font-bold text-emerald-800">
          G
        </span>
        {isGoogleLoading ? "Connecting to Google…" : "Continue with Google"}
      </button>

      <div className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-stone-400">
        <span className="h-px flex-1 bg-stone-200" />
        or with email
        <span className="h-px flex-1 bg-stone-200" />
      </div>

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <label className="block text-sm font-medium text-stone-700">
          Email address
          <input
            autoComplete="email"
            className={inputClassName}
            placeholder="you@example.com"
            type="email"
            {...register("email")}
          />
          {errors.email && <span className="mt-1 block text-xs text-red-700">{errors.email.message}</span>}
        </label>

        <label className="block text-sm font-medium text-stone-700">
          Password
          <input
            autoComplete="current-password"
            className={inputClassName}
            placeholder="At least 8 characters"
            type="password"
            {...register("password")}
          />
          {errors.password && <span className="mt-1 block text-xs text-red-700">{errors.password.message}</span>}
        </label>

        <button className={buttonClassName} disabled={isSubmitting} type="submit">
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <PhoneOtpForm onAuthenticated={() => router.replace(safeNextPath(searchParams.get("next")))} />
      <p aria-live="polite" className="min-h-5 text-sm text-red-700">
        {message}
      </p>
    </div>
  );
}

export function SignUpForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { displayName: "", email: "", password: "", role: "buyer" },
  });

  async function onSubmit(values: SignUpValues) {
    setMessage("");
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { display_name: values.displayName, role: values.role },
          emailRedirectTo: new URL("/auth/callback", window.location.origin).toString(),
        },
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      if (!data.session) {
        setMessage("Check your email to confirm your account, then sign in.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(getErrorMessage(error));
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <label className="block text-sm font-medium text-stone-700">
        Your name
        <input autoComplete="name" className={inputClassName} placeholder="How should we address you?" {...register("displayName")} />
        {errors.displayName && <span className="mt-1 block text-xs text-red-700">{errors.displayName.message}</span>}
      </label>

      <label className="block text-sm font-medium text-stone-700">
        Email address
        <input autoComplete="email" className={inputClassName} placeholder="you@example.com" type="email" {...register("email")} />
        {errors.email && <span className="mt-1 block text-xs text-red-700">{errors.email.message}</span>}
      </label>

      <label className="block text-sm font-medium text-stone-700">
        Password
        <input autoComplete="new-password" className={inputClassName} placeholder="At least 8 characters" type="password" {...register("password")} />
        {errors.password && <span className="mt-1 block text-xs text-red-700">{errors.password.message}</span>}
      </label>

      <fieldset>
        <legend className="text-sm font-medium text-stone-700">I want to</legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <label className="cursor-pointer rounded-xl border border-stone-300 bg-white/80 p-3 text-sm text-stone-700 has-[:checked]:border-emerald-800 has-[:checked]:bg-emerald-50">
            <input className="mr-2 accent-emerald-800" type="radio" value="buyer" {...register("role")} />
            Find books
          </label>
          <label className="cursor-pointer rounded-xl border border-stone-300 bg-white/80 p-3 text-sm text-stone-700 has-[:checked]:border-emerald-800 has-[:checked]:bg-emerald-50">
            <input className="mr-2 accent-emerald-800" type="radio" value="seller" {...register("role")} />
            Sell books too
          </label>
        </div>
      </fieldset>

      <button className={buttonClassName} disabled={isSubmitting} type="submit">
        {isSubmitting ? "Creating account…" : "Create your account"}
      </button>
      <p aria-live="polite" className="min-h-5 text-sm text-red-700">
        {message}
      </p>
    </form>
  );
}

function PhoneOtpForm({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [message, setMessage] = useState("");
  const phoneForm = useForm<PhoneValues>({ resolver: zodResolver(phoneSchema) });
  const otpForm = useForm<OtpValues>({ resolver: zodResolver(otpSchema) });

  async function requestCode(values: PhoneValues) {
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        phone: values.phone,
        options: { shouldCreateUser: false },
      });
      if (error) {
        setMessage(error.message);
        return;
      }
      setPhone(values.phone);
      setOtpSent(true);
      setMessage("Code sent. Check your SMS messages.");
    } catch (error) {
      setMessage(getErrorMessage(error));
    }
  }

  async function verifyCode(values: OtpValues) {
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        phone,
        token: values.token,
        type: "sms",
      });
      if (error) {
        setMessage(error.message);
        return;
      }
      onAuthenticated();
    } catch (error) {
      setMessage(getErrorMessage(error));
    }
  }

  return (
    <details className="rounded-2xl border border-stone-200 bg-white/50 px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-stone-700">
        Sign in with a phone code
      </summary>
      <div className="mt-4">
        {!otpSent ? (
          <form className="space-y-3" onSubmit={phoneForm.handleSubmit(requestCode)} noValidate>
            <label className="block text-sm font-medium text-stone-700">
              Phone number
              <input
                autoComplete="tel"
                className={inputClassName}
                onChange={(event) => phoneForm.setValue("phone", event.target.value)}
                placeholder="+919876543210"
                type="tel"
              />
              {phoneForm.formState.errors.phone && (
                <span className="mt-1 block text-xs text-red-700">
                  {phoneForm.formState.errors.phone.message}
                </span>
              )}
            </label>
            <button className={buttonClassName} disabled={phoneForm.formState.isSubmitting} type="submit">
              {phoneForm.formState.isSubmitting ? "Sending code…" : "Send SMS code"}
            </button>
          </form>
        ) : (
          <form className="space-y-3" onSubmit={otpForm.handleSubmit(verifyCode)} noValidate>
            <label className="block text-sm font-medium text-stone-700">
              Verification code sent to {phone}
              <input
                autoComplete="one-time-code"
                className={inputClassName}
                inputMode="numeric"
                {...otpForm.register("token")}
              />
              {otpForm.formState.errors.token && (
                <span className="mt-1 block text-xs text-red-700">
                  {otpForm.formState.errors.token.message}
                </span>
              )}
            </label>
            <button className={buttonClassName} disabled={otpForm.formState.isSubmitting} type="submit">
              {otpForm.formState.isSubmitting ? "Verifying…" : "Verify and sign in"}
            </button>
          </form>
        )}
        <p aria-live="polite" className="mt-3 min-h-5 text-sm text-stone-600">
          {message}
        </p>
      </div>
    </details>
  );
}
