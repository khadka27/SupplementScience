import { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Admin Setup | SupplementDecoded",
  description: "Initialize the administrator account for SupplementDecoded.",
};

export default function AdminSetupPage() {
  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 py-12"
      style={{ backgroundColor: "var(--adm-canvas)" }}
    >
      <div className="adm-panel w-full max-w-[560px] p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl mb-1"
            style={{
              backgroundColor: "var(--adm-accent)",
              color: "var(--adm-on-accent)",
            }}
            aria-hidden="true"
          >
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1
            className="text-[24px] font-bold tracking-tight m-0"
            style={{ color: "var(--adm-text)" }}
          >
            Admin Account Setup
          </h1>
          <p
            className="text-[14px] m-0"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            Initialize the first administrator account on a fresh deployment.
          </p>
        </div>

        <ol className="space-y-4 m-0 p-0 list-none">
          <li className="flex items-start gap-3">
            <CheckCircle2
              className="h-5 w-5 mt-0.5 shrink-0"
              style={{ color: "var(--adm-accent)" }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="text-[14.5px] font-semibold m-0">
                1. Initialize default account
              </h2>
              <p
                className="text-[13px] m-0 mt-0.5"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                Posts to <code className="font-mono">/api/admin/init</code> if
                no administrator exists yet.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <CheckCircle2
              className="h-5 w-5 mt-0.5 shrink-0"
              style={{ color: "var(--adm-accent)" }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="text-[14.5px] font-semibold m-0">
                2. Sign in &amp; rotate credentials immediately
              </h2>
              <p
                className="text-[13px] m-0 mt-0.5"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                After signing in, open Settings → Account &amp; Security to set
                a strong personal password.
              </p>
            </div>
          </li>
        </ol>

        <div
          className="pt-4 border-t flex flex-col sm:flex-row gap-2.5"
          style={{ borderColor: "var(--adm-border)" }}
        >
          <form action="/api/admin/init" method="POST" className="flex-1">
            <button type="submit" className="adm-btn adm-btn-primary w-full">
              Initialize Admin Account
            </button>
          </form>
          <Link
            href="/admin/login"
            className="adm-btn adm-btn-outline no-underline flex-1"
          >
            <span>Go to Sign In</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
