import Link from "next/link";

type AuthCardProps = {
  children: React.ReactNode;
  mode: "sign-in" | "sign-up";
};

export function AuthCard({ children, mode }: AuthCardProps) {
  const isSignIn = mode === "sign-in";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f6f3eb] px-4 py-12 text-stone-900">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-12 h-72 w-72 rounded-full bg-emerald-200/50 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-amber-200/60 blur-3xl" />
      <section className="relative w-full max-w-md rounded-[2rem] border border-white/80 bg-white/75 p-7 shadow-[0_24px_80px_-32px_rgba(27,52,40,0.28)] backdrop-blur-xl sm:p-9">
        <Link className="inline-flex items-center gap-2 text-sm font-semibold tracking-wide text-emerald-950" href="/">
          <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-950 text-white">
            b
          </span>
          BookLoop
        </Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-800">
          A second life for every book
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-stone-950">
          {isSignIn ? "Welcome back" : "Join the loop"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          {isSignIn
            ? "Pick up where you left off. Your next chapter is waiting."
            : "Find affordable school books, or pass yours on to another student."}
        </p>
        <div className="mt-7">{children}</div>
        <p className="mt-6 text-center text-sm text-stone-600">
          {isSignIn ? "New to BookLoop?" : "Already have an account?"}{" "}
          <Link
            className="font-semibold text-emerald-900 underline-offset-4 hover:underline"
            href={isSignIn ? "/auth/sign-up" : "/auth/sign-in"}
          >
            {isSignIn ? "Create an account" : "Sign in"}
          </Link>
        </p>
        <p className="mt-6 text-center text-xs leading-5 text-stone-500">
          By continuing, you agree to help make learning more affordable and sustainable.
        </p>
      </section>
    </main>
  );
}
