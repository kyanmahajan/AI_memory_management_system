"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  Brain,
  Eye,
  EyeSlash,
  LockKey,
  Moon,
  ShieldCheck,
  Stack,
  Sun,
  WarningCircle,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { BrandMark } from "@/components/shared/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authApi } from "@/lib/auth-api";
import { useAuthUser } from "@/hooks/use-memlayer";
import { cn } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const signupSchema = z.object({
  name: z.string().min(2, "Enter your full name").max(80),
  email: z.string().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

type Mode = "login" | "signup";

export function AuthScreen({ defaultMode = "login" }: { defaultMode?: Mode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const { data: existingUser } = useAuthUser();

  const [mode, setMode] = useState<Mode>(defaultMode);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    if (existingUser) {
      router.replace("/memories");
    }
  }, [existingUser, router]);

  useEffect(() => {
    authApi.getStatus().then((s) => setGoogleConfigured(s.googleConfigured));
  }, []);

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const signupForm = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onAuthSuccess = async (userName: string, isSignup: boolean) => {
    await queryClient.invalidateQueries();
    toast.success(isSignup ? `Workspace created — welcome, ${userName}` : `Welcome back, ${userName}`);
    router.replace("/memories");
  };

  const handleLogin = async (values: z.infer<typeof loginSchema>) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const res = await authApi.login(values);
      await onAuthSuccess(res.user.name, false);
    } catch (err) {
      setServerError(
        err instanceof TypeError
          ? "Cannot reach MemLayer API at localhost:4000. Start the NestJS backend."
          : err instanceof Error
            ? err.message
            : "Sign in failed",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (values: z.infer<typeof signupSchema>) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const res = await authApi.register(values);
      await onAuthSuccess(res.user.name, true);
    } catch (err) {
      setServerError(
        err instanceof TypeError
          ? "Cannot reach MemLayer API at localhost:4000. Start the NestJS backend."
          : err instanceof Error
            ? err.message
            : "Could not create account",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = () => {
    if (googleConfigured === false) {
      toast.info(
        "Google OAuth isn't configured yet — add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in backend/.env.",
      );
      return;
    }
    window.location.href = authApi.getGoogleOAuthUrl();
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setServerError(null);
    router.replace(next === "login" ? "/login" : "/signup");
  };

  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      {/* Subtle architectural background grid + restrained indigo ambient glow */}
      <div className="surface-grid-bg pointer-events-none absolute inset-0 opacity-60" />
      <div
        className="pointer-events-none absolute -top-[200px] left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full opacity-20 blur-[110px]"
        style={{ background: "radial-gradient(circle, #4f46e5, transparent 70%)" }}
      />

      {/* Top-right theme switcher */}
      <div className="absolute right-4 top-4 z-20">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label="Toggle color theme"
        >
          <Sun className="hidden dark:block" size={16} aria-hidden="true" />
          <Moon className="block dark:hidden" size={16} aria-hidden="true" />
        </Button>
      </div>

      {/* Left Brand Showcase */}
      <div className="relative hidden w-[46%] flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--surface-sidebar)]/85 p-10 backdrop-blur-sm lg:flex xl:p-14">
        <div className="inline-flex w-fit items-center gap-2.5">
          <BrandMark className="h-7 w-7" />
          <span className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            MemLayer
          </span>
        </div>

        <div className="my-auto max-w-[420px] space-y-8">
          <div className="space-y-3">
            <h1 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--text-primary)]">
              One memory layer.
              <br />
              <span className="text-[var(--text-secondary)]">
                Built for developers.
              </span>
            </h1>
            <p className="text-[14px] leading-6 text-[var(--text-secondary)]">
              Create structured memories, split them into ordered chunks, organize by project, and keep version history stored safely in PostgreSQL.
            </p>
          </div>

          <ul className="space-y-4 text-[13px] text-[var(--text-secondary)]">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-2)] text-[var(--brand-text)]">
                <Stack size={15} aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium text-[var(--text-primary)]">Manual Memories & Chunks</p>
                <p className="mt-0.5 text-[12px] text-[var(--text-tertiary)]">
                  Add, edit, reorder, and tag chunks with automatic token counting.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-2)] text-[var(--status-success-text)]">
                <ShieldCheck size={15} aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium text-[var(--text-primary)]">Secure JWT & OAuth Sessions</p>
                <p className="mt-0.5 text-[12px] text-[var(--text-tertiary)]">
                  HttpOnly cookie authentication backed by bcrypt & NestJS Passport.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-2)] text-[var(--brand-text)]">
                <Brain size={15} aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium text-[var(--text-primary)]">Ready for Cross-AI Sync</p>
                <p className="mt-0.5 text-[12px] text-[var(--text-tertiary)]">
                  Clean PostgreSQL + Prisma foundation prepared for ChatGPT, Claude, Gemini & Cursor.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <p className="font-mono text-[11px] text-[var(--text-tertiary)]">
          NestJS · Prisma · Aiven PostgreSQL
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="relative flex flex-1 flex-col items-center justify-center p-5 sm:p-8">
        <Link href="/login" className="mb-7 inline-flex items-center gap-2 lg:hidden">
          <BrandMark />
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            MemLayer
          </span>
        </Link>

        <div className="surface-elevated w-full max-w-[400px] rounded-[12px] border border-[var(--border-default)] bg-[var(--surface-1)] p-6 sm:p-7 shadow-[var(--shadow-popover)]">
          <div className="space-y-1.5 text-center">
            <h2 className="text-[19px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
              {mode === "login" ? "Sign in to MemLayer" : "Create your workspace"}
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              {mode === "login"
                ? "Enter your credentials to access your memories."
                : "Your personal workspace and General collection are created automatically."}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-5 grid grid-cols-2 gap-1 rounded-[7px] border border-[var(--border-default)] bg-[var(--surface-2)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => switchMode("login")}
              className={cn(
                "rounded-[5px] py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer",
                mode === "login"
                  ? "bg-[var(--surface-1)] text-[var(--text-primary)] border border-[var(--border-default)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent",
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => switchMode("signup")}
              className={cn(
                "rounded-[5px] py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer",
                mode === "signup"
                  ? "bg-[var(--surface-1)] text-[var(--text-primary)] border border-[var(--border-default)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent",
              )}
            >
              Create Account
            </button>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="mt-5 w-full justify-center gap-2.5"
            onClick={handleGoogleClick}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            <span>Continue with Google</span>
            {googleConfigured === false && (
              <span className="ml-auto rounded-[4px] bg-[var(--surface-3)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-tertiary)]">
                setup later
              </span>
            )}
          </Button>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="text-[11px] uppercase tracking-[0.06em] text-[var(--text-tertiary)]">
              or with email
            </span>
            <span className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-[6px] border border-[var(--status-danger-text)]/25 bg-[var(--status-danger-soft)] p-3 text-[12px] leading-4.5 text-[var(--status-danger-text)]"
            >
              <WarningCircle size={15} weight="fill" className="mt-0.5 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="text-[12px] font-medium text-[var(--text-primary)]">
                  Email
                </label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  {...loginForm.register("email")}
                />
                {loginForm.formState.errors.email && (
                  <p className="text-[11.5px] text-[var(--status-danger-text)]">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="text-[12px] font-medium text-[var(--text-primary)]">
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="pr-9"
                    {...loginForm.register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showPassword ? <EyeSlash size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {loginForm.formState.errors.password && (
                  <p className="text-[11.5px] text-[var(--status-danger-text)]">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Signing in..." : "Sign In"}
                {!submitting && <ArrowRight size={14} weight="bold" aria-hidden="true" />}
              </Button>
            </form>
          ) : (
            <form onSubmit={signupForm.handleSubmit(handleSignup)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="signup-name" className="text-[12px] font-medium text-[var(--text-primary)]">
                  Full Name
                </label>
                <Input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  {...signupForm.register("name")}
                />
                {signupForm.formState.errors.name && (
                  <p className="text-[11.5px] text-[var(--status-danger-text)]">
                    {signupForm.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-email" className="text-[12px] font-medium text-[var(--text-primary)]">
                  Email
                </label>
                <Input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  {...signupForm.register("email")}
                />
                {signupForm.formState.errors.email && (
                  <p className="text-[11.5px] text-[var(--status-danger-text)]">
                    {signupForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="signup-password" className="text-[12px] font-medium text-[var(--text-primary)]">
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className="pr-9"
                    {...signupForm.register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showPassword ? <EyeSlash size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {signupForm.formState.errors.password && (
                  <p className="text-[11.5px] text-[var(--status-danger-text)]">
                    {signupForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Creating workspace..." : "Create Account"}
                {!submitting && <ArrowRight size={14} weight="bold" aria-hidden="true" />}
              </Button>
            </form>
          )}

          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11.5px] text-[var(--text-tertiary)]">
            <LockKey size={12} aria-hidden="true" />
            <span>HttpOnly JWT cookie authentication</span>
          </div>
        </div>
      </div>
    </div>
  );
}
