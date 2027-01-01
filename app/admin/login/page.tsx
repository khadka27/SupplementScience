"use client";

import React, { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import {
  AdminAlert,
  AdminButton,
  AdminField,
} from "@/components/admin/ui/AdminPrimitives";

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        username: formData.username,
        password: formData.password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid username or password.");
      } else if (result?.ok) {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("A network error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: "var(--adm-canvas)" }}
    >
      <div className="adm-panel w-full max-w-[420px] p-6 sm:p-8 space-y-6">
        <div className="space-y-3 text-center">
          <div
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "var(--adm-accent)",
              color: "var(--adm-on-accent)",
            }}
            aria-hidden="true"
          >
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1
              className="text-[22px] font-bold tracking-tight m-0"
              style={{ color: "var(--adm-text)" }}
            >
              Sign in to SupplementDecoded
            </h1>
            <p
              className="text-[13.5px] mt-1 m-0"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              Authenticated editorial console for managing research content.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <AdminAlert variant="danger">{error}</AdminAlert>}

          <AdminField id="username" label="Username" required>
            <input
              id="username"
              type="text"
              autoComplete="username"
              required
              autoFocus
              disabled={isLoading}
              value={formData.username}
              onChange={(e) =>
                setFormData((p) => ({ ...p, username: e.target.value }))
              }
              placeholder="Enter admin username"
              className="adm-input w-full px-3"
            />
          </AdminField>

          <AdminField id="password" label="Password" required>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={isLoading}
              value={formData.password}
              onChange={(e) =>
                setFormData((p) => ({ ...p, password: e.target.value }))
              }
              placeholder="Enter password"
              className="adm-input w-full px-3"
            />
          </AdminField>

          <AdminButton
            type="submit"
            loading={isLoading}
            className="w-full"
          >
            Sign In
          </AdminButton>
        </form>

        <div
          className="pt-4 border-t text-center text-[13px]"
          style={{
            borderColor: "var(--adm-border)",
            color: "var(--adm-text-secondary)",
          }}
        >
          <Link
            href="/"
            className="font-medium hover:underline no-underline"
            style={{ color: "var(--adm-accent)" }}
          >
            Return to public site
          </Link>
        </div>
      </div>
    </div>
  );
}
