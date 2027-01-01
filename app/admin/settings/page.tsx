"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Key,
  Palette,
  Save,
  Shield,
  User,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminLayout";
import { AppearanceCustomizer } from "@/components/admin/settings/AppearanceCustomizer";
import { ServiceTokenManager } from "@/components/admin/ServiceTokenManager";
import {
  AdminAlert,
  AdminBadge,
  AdminButton,
  AdminField,
  AdminPageHeader,
  AdminPanel,
  AdminSkeletonRows,
} from "@/components/admin/ui/AdminPrimitives";

type SettingsSection = "appearance" | "profile" | "security" | "tokens";

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{
    id: SettingsSection;
    label: string;
    scope: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}> = [
  {
    heading: "Personal Preferences",
    items: [
      {
        id: "appearance",
        label: "Appearance & Layout",
        scope: "This device",
        icon: Palette,
      },
    ],
  },
  {
    heading: "Account & Security",
    items: [
      {
        id: "profile",
        label: "Profile",
        scope: "Account",
        icon: User,
      },
      {
        id: "security",
        label: "Credentials",
        scope: "Account",
        icon: Shield,
      },
    ],
  },
  {
    heading: "Workspace Integrations",
    items: [
      {
        id: "tokens",
        label: "API Service Tokens",
        scope: "Workspace",
        icon: Key,
      },
    ],
  },
];

const VALID_SECTIONS = new Set<SettingsSection>([
  "appearance",
  "profile",
  "security",
  "tokens",
]);

function SettingsPageContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab = searchParams.get("tab") as SettingsSection | null;
  const [activeSection, setActiveSection] = useState<SettingsSection>(
    initialTab && VALID_SECTIONS.has(initialTab) ? initialTab : "appearance",
  );

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "danger";
    text: string;
  } | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    currentPassword: "",
    newUsername: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/admin/login");
    }
  }, [status, router]);

  useEffect(() => {
    const tabParam = searchParams.get("tab") as SettingsSection | null;
    if (tabParam && VALID_SECTIONS.has(tabParam)) {
      setActiveSection(tabParam);
    }
  }, [searchParams]);

  const selectSection = (section: SettingsSection) => {
    setActiveSection(section);
    setMessage(null);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", section);
    router.replace(`/admin/settings?${params.toString()}`, { scroll: false });
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/update-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setMessage({ type: "success", text: "Profile updated successfully." });
        setFormData((prev) => ({ ...prev, name: "", email: "" }));
      } else {
        setMessage({
          type: "danger",
          text: data.error || "Failed to update profile.",
        });
      }
    } catch {
      setMessage({ type: "danger", text: "Network error while updating profile." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangeCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    if (formData.newPassword !== formData.confirmPassword) {
      setMessage({ type: "danger", text: "New passwords do not match." });
      setIsLoading(false);
      return;
    }

    if (formData.newPassword && formData.newPassword.length < 6) {
      setMessage({
        type: "danger",
        text: "New password must be at least 6 characters.",
      });
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/admin/change-credentials", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: formData.currentPassword,
          newUsername: formData.newUsername,
          newPassword: formData.newPassword,
        }),
      });
      const data = await response.json();

      if (response.ok) {
        setMessage({
          type: "success",
          text: "Credentials updated. Redirecting to sign in…",
        });
        setFormData((prev) => ({
          ...prev,
          currentPassword: "",
          newUsername: "",
          newPassword: "",
          confirmPassword: "",
        }));
        setTimeout(() => {
          router.push("/admin/login");
        }, 1800);
      } else {
        setMessage({
          type: "danger",
          text: data.error || "Failed to update credentials.",
        });
      }
    } catch {
      setMessage({
        type: "danger",
        text: "Network error while updating credentials.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (status === "loading") {
    return (
      <AdminShell>
        <AdminSkeletonRows rows={5} />
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <AdminPageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Settings" },
        ]}
        title="Settings"
        description="Configure personal interface preferences for this device alongside account security and API tokens."
      />

      {message && (
        <AdminAlert variant={message.type} className="mb-5">
          {message.text}
        </AdminAlert>
      )}

      {/* Compact Mobile Section Selector */}
      <div className="lg:hidden mb-5">
        <label
          htmlFor="settings-section-select"
          className="block text-[13px] font-semibold mb-1.5"
          style={{ color: "var(--adm-text)" }}
        >
          Settings section
        </label>
        <select
          id="settings-section-select"
          value={activeSection}
          onChange={(e) => selectSection(e.target.value as SettingsSection)}
          className="adm-select w-full"
        >
          {NAV_GROUPS.map((group) => (
            <optgroup key={group.heading} label={group.heading}>
              {group.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} ({item.scope})
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Desktop Grouped Settings Index + Section Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[264px_minmax(0,1fr)] gap-6 items-start">
        <aside
          aria-label="Settings sections"
          className="hidden lg:block adm-panel p-3 space-y-5 sticky top-4"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.heading} className="space-y-1">
              <p
                className="px-2.5 text-[11px] font-semibold uppercase tracking-wider m-0 mb-1.5"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                {group.heading}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => selectSection(item.id)}
                    className="relative w-full flex items-start gap-2.5 px-2.5 py-2 text-left transition-colors"
                    style={{
                      borderRadius: "var(--adm-radius-ctrl)",
                      backgroundColor: active
                        ? "var(--adm-selected)"
                        : "transparent",
                      color: active
                        ? "var(--adm-text)"
                        : "var(--adm-text-secondary)",
                    }}
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full"
                        style={{ backgroundColor: "var(--adm-accent)" }}
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="h-4 w-4 shrink-0 mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-medium leading-snug">
                        {item.label}
                      </span>
                      <span
                        className="block text-[11px] leading-tight mt-0.5"
                        style={{ color: "var(--adm-text-secondary)" }}
                      >
                        {item.scope}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <div className="min-w-0">
          {activeSection === "appearance" && <AppearanceCustomizer />}

          {activeSection === "profile" && (
            <div className="max-w-[740px]">
              <AdminPanel
                title="Administrator Profile"
                description="Update the display name and contact email associated with your administrator account."
                actions={
                  <AdminBadge variant="neutral">
                    Signed in as {session?.user?.name || "Admin"}
                  </AdminBadge>
                }
              >
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <AdminField
                    id="profile-name"
                    label="Display Name"
                    helper={`Current: ${session?.user?.name || "Not set"}`}
                  >
                    <input
                      id="profile-name"
                      type="text"
                      placeholder="Enter updated display name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      disabled={isLoading}
                      className="adm-input"
                    />
                  </AdminField>

                  <AdminField
                    id="profile-email"
                    label="Email Address"
                    helper={`Current: ${session?.user?.email || "Not set"}`}
                  >
                    <input
                      id="profile-email"
                      type="email"
                      placeholder="name@supplementdecoded.com"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      disabled={isLoading}
                      className="adm-input"
                    />
                  </AdminField>

                  <div className="pt-2">
                    <AdminButton
                      type="submit"
                      variant="primary"
                      loading={isLoading}
                      disabled={!formData.name.trim() && !formData.email.trim()}
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      Update profile
                    </AdminButton>
                  </div>
                </form>
              </AdminPanel>
            </div>
          )}

          {activeSection === "security" && (
            <div className="max-w-[740px]">
              <AdminPanel
                title="Login Credentials"
                description="Change your administrator username or password. Changing credentials requires signing in again."
              >
                <form onSubmit={handleChangeCredentials} className="space-y-4">
                  <AdminField
                    id="current-password"
                    label="Current Password"
                    required
                  >
                    <input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter current password"
                      value={formData.currentPassword}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          currentPassword: e.target.value,
                        })
                      }
                      disabled={isLoading}
                      required
                      className="adm-input"
                    />
                  </AdminField>

                  <hr
                    className="border-0 border-t my-4"
                    style={{ borderColor: "var(--adm-border)" }}
                  />

                  <AdminField
                    id="new-username"
                    label="New Username"
                    optional
                    helper="Leave blank to keep your current username."
                  >
                    <input
                      id="new-username"
                      type="text"
                      autoComplete="username"
                      placeholder="Leave blank to keep current"
                      value={formData.newUsername}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          newUsername: e.target.value,
                        })
                      }
                      disabled={isLoading}
                      className="adm-input"
                    />
                  </AdminField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <AdminField
                      id="new-password"
                      label="New Password"
                      optional
                      helper="Minimum 6 characters."
                    >
                      <input
                        id="new-password"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Leave blank to keep current"
                        value={formData.newPassword}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            newPassword: e.target.value,
                          })
                        }
                        disabled={isLoading}
                        className="adm-input"
                      />
                    </AdminField>

                    <AdminField
                      id="confirm-password"
                      label="Confirm New Password"
                      optional
                    >
                      <input
                        id="confirm-password"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        value={formData.confirmPassword}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            confirmPassword: e.target.value,
                          })
                        }
                        disabled={isLoading}
                        className="adm-input"
                      />
                    </AdminField>
                  </div>

                  <AdminAlert variant="warning">
                    You will be signed out immediately after saving new credentials.
                  </AdminAlert>

                  <div className="pt-1">
                    <AdminButton
                      type="submit"
                      variant="danger"
                      loading={isLoading}
                    >
                      <Key className="h-4 w-4" aria-hidden="true" />
                      Update credentials
                    </AdminButton>
                  </div>
                </form>
              </AdminPanel>
            </div>
          )}

          {activeSection === "tokens" && <ServiceTokenManager />}
        </div>
      </div>
    </AdminShell>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <AdminShell>
          <AdminSkeletonRows rows={5} />
        </AdminShell>
      }
    >
      <SettingsPageContent />
    </Suspense>
  );
}
