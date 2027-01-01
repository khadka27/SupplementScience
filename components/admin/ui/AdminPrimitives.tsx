"use client";

import React from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Info,
  Loader2,
  Lock,
  RefreshCw,
} from "lucide-react";
import * as SelectPrimitive from "@radix-ui/react-select";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/* ── 1. AdminButton ──────────────────────────────────────────────────────── */
export type AdminButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "danger-outline";

export interface AdminButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdminButtonVariant;
  size?: "sm" | "md" | "icon";
  loading?: boolean;
}

export const AdminButton = React.forwardRef<
  HTMLButtonElement,
  AdminButtonProps
>(function AdminButton(
  {
    variant = "primary",
    size = "md",
    loading = false,
    disabled,
    className,
    children,
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "adm-btn",
        `adm-btn-${variant}`,
        size === "sm" && "adm-btn-sm",
        size === "icon" && "adm-btn-icon",
        className,
      )}
      {...props}
    >
      {loading && (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      )}
      {children}
    </button>
  );
});

/* ── 2. AdminBadge (Semantic status — never color-only) ──────────────────── */
export type AdminBadgeVariant =
  | "success"
  | "warning"
  | "info"
  | "danger"
  | "neutral";

export function AdminBadge({
  variant = "neutral",
  icon,
  dot = false,
  className,
  children,
}: {
  variant?: AdminBadgeVariant;
  icon?: React.ReactNode;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={cn("adm-badge", `adm-badge-${variant}`, className)}>
      {icon ? (
        <span className="shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : dot ? (
        <span
          className="h-1.5 w-1.5 rounded-full bg-current shrink-0"
          aria-hidden="true"
        />
      ) : null}
      <span>{children}</span>
    </span>
  );
}

/* ── 3. AdminPanel / Section ─────────────────────────────────────────────── */
export function AdminPanel({
  title,
  description,
  actions,
  noPadding = false,
  className,
  children,
  id,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  noPadding?: boolean;
  className?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={cn("adm-panel overflow-hidden", className)}
    >
      {(title || description || actions) && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b"
          style={{
            borderColor: "var(--adm-border)",
            padding: "calc(var(--adm-card-pad) * 0.8) var(--adm-card-pad)",
          }}
        >
          <div className="min-w-0">
            {title && (
              <h2
                className="font-semibold tracking-tight truncate"
                style={{
                  fontSize: "calc(18px * var(--adm-scale))",
                  color: "var(--adm-text)",
                }}
              >
                {title}
              </h2>
            )}
            {description && (
              <p
                className="mt-0.5"
                style={{
                  fontSize: "calc(13px * var(--adm-scale))",
                  color: "var(--adm-text-secondary)",
                }}
              >
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0">{actions}</div>
          )}
        </div>
      )}
      <div style={noPadding ? undefined : { padding: "var(--adm-card-pad)" }}>
        {children}
      </div>
    </section>
  );
}

/* ── 4. AdminBreadcrumbs & AdminPageHeader ───────────────────────────────── */
export interface AdminBreadcrumbItem {
  label: string;
  href?: string;
}

export function AdminBreadcrumbs({
  items,
  className,
}: {
  items: AdminBreadcrumbItem[];
  className?: string;
}) {
  if (!items || items.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className={cn("mb-2", className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-[13px] m-0 p-0 list-none">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: "var(--adm-text-secondary)", opacity: 0.6 }}
                  aria-hidden="true"
                />
              )}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="font-medium hover:underline transition-colors"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className="font-semibold"
                  style={{ color: isLast ? "var(--adm-text)" : "var(--adm-text-secondary)" }}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function AdminPageHeader({
  breadcrumbs,
  title,
  count,
  description,
  primaryAction,
  secondaryActions,
  meta,
  className,
}: {
  breadcrumbs?: AdminBreadcrumbItem[];
  title: string;
  count?: number | string;
  description?: string;
  primaryAction?: React.ReactNode;
  secondaryActions?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
      style={{ marginBottom: "var(--adm-section-gap)" }}
    >
      <div className="min-w-0 flex-1">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <AdminBreadcrumbs items={breadcrumbs} />
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1
            className="font-bold tracking-tight leading-tight m-0"
            style={{
              fontSize: "clamp(1.5rem, 2.2vw, 1.875rem)",
              color: "var(--adm-text)",
            }}
          >
            {title}
          </h1>
          {count !== undefined && (
            <span
              className="adm-badge adm-badge-neutral adm-num"
              aria-label={`${count} matching items`}
            >
              {count}
            </span>
          )}
          {meta}
        </div>
        {description && (
          <p
            className="mt-1.5 max-w-[68ch] m-0"
            style={{
              fontSize: "calc(14px * var(--adm-scale))",
              color: "var(--adm-text-secondary)",
            }}
          >
            {description}
          </p>
        )}
      </div>

      {(secondaryActions || primaryAction) && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {secondaryActions}
          {primaryAction}
        </div>
      )}
    </header>
  );
}

/* ── 5. AdminKpiCard ─────────────────────────────────────────────────────── */
export function AdminKpiCard({
  label,
  value,
  subtext,
  delta,
  deltaVariant = "neutral",
  href,
  icon,
}: {
  label: string;
  value: number | string;
  subtext?: string;
  delta?: string;
  deltaVariant?: AdminBadgeVariant;
  href?: string;
  icon?: React.ReactNode;
}) {
  const inner = (
    <div
      className={cn(
        "adm-panel h-full flex flex-col justify-between transition-colors",
        href && "group hover:border-[var(--adm-accent)]",
      )}
      style={{ padding: "var(--adm-card-pad)" }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="font-medium truncate"
          style={{
            fontSize: "calc(13px * var(--adm-scale))",
            color: "var(--adm-text-secondary)",
          }}
        >
          {label}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {icon && (
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
              style={{
                backgroundColor: "var(--adm-subtle)",
                color: "var(--adm-accent)",
              }}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          {href && (
            <ArrowUpRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              style={{ color: "var(--adm-text-secondary)" }}
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <span
          className="adm-num font-bold tracking-tight leading-none"
          style={{
            fontSize: "calc(28px * var(--adm-scale))",
            color: "var(--adm-text)",
          }}
        >
          {typeof value === "number" ? value.toLocaleString("en-US") : value}
        </span>
        {delta && (
          <AdminBadge variant={deltaVariant} className="adm-num">
            {delta}
          </AdminBadge>
        )}
      </div>

      {subtext && (
        <p
          className="mt-2 m-0 truncate"
          style={{
            fontSize: "calc(13px * var(--adm-scale))",
            color: "var(--adm-text-secondary)",
          }}
        >
          {subtext}
        </p>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-[var(--adm-radius-panel)] no-underline"
      >
        {inner}
      </Link>
    );
  }
  return inner;
}

/* ── 6. AdminAlert ───────────────────────────────────────────────────────── */
export function AdminAlert({
  variant = "info",
  title,
  children,
  action,
  className,
}: {
  variant?: "info" | "success" | "warning" | "danger";
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const Icon =
    variant === "success"
      ? CheckCircle2
      : variant === "warning"
        ? AlertTriangle
        : variant === "danger"
          ? AlertCircle
          : Info;

  return (
    <div
      role={variant === "danger" ? "alert" : "status"}
      className={cn(
        "flex flex-col sm:flex-row sm:items-start justify-between gap-3 px-4 py-3 border",
        className,
      )}
      style={{
        borderRadius: "var(--adm-radius-ctrl)",
        backgroundColor: `var(--adm-${variant}-bg)`,
        borderColor: `var(--adm-${variant}-border)`,
        color: `var(--adm-${variant}-text)`,
      }}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 text-[13.5px] leading-relaxed">
          {title && <p className="font-semibold m-0 mb-0.5">{title}</p>}
          <div>{children}</div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ── 7. AdminEmptyState (empty, filtered-empty, error, denied) ───────────── */
export function AdminEmptyState({
  kind = "empty",
  icon,
  title,
  description,
  action,
}: {
  kind?: "empty" | "filtered" | "error" | "denied";
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  const DefaultIcon =
    kind === "error"
      ? AlertCircle
      : kind === "denied"
        ? Lock
        : RefreshCw;

  return (
    <div
      className="adm-panel flex flex-col items-center justify-center text-center py-12 px-6"
      role={kind === "error" ? "alert" : undefined}
    >
      <div
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border"
        style={{
          backgroundColor:
            kind === "error"
              ? "var(--adm-danger-bg)"
              : kind === "denied"
                ? "var(--adm-warning-bg)"
                : "var(--adm-subtle)",
          borderColor:
            kind === "error"
              ? "var(--adm-danger-border)"
              : kind === "denied"
                ? "var(--adm-warning-border)"
                : "var(--adm-border)",
          color:
            kind === "error"
              ? "var(--adm-danger-text)"
              : kind === "denied"
                ? "var(--adm-warning-text)"
                : "var(--adm-accent)",
        }}
        aria-hidden="true"
      >
        {icon || <DefaultIcon className="h-5 w-5" />}
      </div>
      <h2
        className="font-semibold m-0"
        style={{
          fontSize: "calc(17px * var(--adm-scale))",
          color: "var(--adm-text)",
        }}
      >
        {title}
      </h2>
      <p
        className="mt-1.5 max-w-[46ch] m-0"
        style={{
          fontSize: "calc(14px * var(--adm-scale))",
          color: "var(--adm-text-secondary)",
        }}
      >
        {description}
      </p>
      {action && <div className="mt-5 flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

/* ── 8. AdminField (persistent label, helper, error) ─────────────────────── */
export function AdminField({
  id,
  label,
  required,
  optional,
  helper,
  error,
  children,
  className,
}: {
  id?: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  helper?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="text-[13px] font-semibold"
          style={{ color: "var(--adm-text)" }}
        >
          {label}
          {required && (
            <span
              className="ml-1"
              style={{ color: "var(--adm-danger-text)" }}
              aria-hidden="true"
            >
              *
            </span>
          )}
        </label>
        {optional && !required && (
          <span
            className="text-[12px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            Optional
          </span>
        )}
      </div>
      {children}
      {error ? (
        <p
          id={id ? `${id}-error` : undefined}
          role="alert"
          className="text-[13px] font-medium m-0"
          style={{ color: "var(--adm-danger-text)" }}
        >
          {error}
        </p>
      ) : helper ? (
        <p
          id={id ? `${id}-helper` : undefined}
          className="text-[13px] m-0"
          style={{ color: "var(--adm-text-secondary)" }}
        >
          {helper}
        </p>
      ) : null}
    </div>
  );
}

/* ── 9. AdminConfirmDialog ───────────────────────────────────────────────── */
export function AdminConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = true,
  loading = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        style={{
          backgroundColor: "var(--adm-surface)",
          borderColor: "var(--adm-border)",
          borderRadius: "var(--adm-radius-dialog)",
          color: "var(--adm-text)",
          boxShadow: "var(--adm-overlay-shadow)",
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle style={{ color: "var(--adm-text)" }}>
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription
            style={{ color: "var(--adm-text-secondary)" }}
          >
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel
            disabled={loading}
            className="adm-btn adm-btn-outline m-0"
          >
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            onClick={(e) => {
              e.preventDefault();
              void onConfirm();
            }}
            className={cn(
              "adm-btn m-0",
              destructive ? "adm-btn-danger" : "adm-btn-primary",
            )}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* ── 10. AdminSkeletonRows ───────────────────────────────────────────────── */
export function AdminSkeletonRows({ rows = 6 }: { rows?: number }) {
  return (
    <div
      className="adm-panel divide-y overflow-hidden"
      style={{ borderColor: "var(--adm-border)" }}
      aria-busy="true"
      aria-label="Loading records"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-4 px-4 py-3.5 animate-pulse"
          style={{ borderColor: "var(--adm-border)" }}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div
              className="h-4 w-4 rounded"
              style={{ backgroundColor: "var(--adm-subtle)" }}
            />
            <div className="space-y-2 flex-1 max-w-md">
              <div
                className="h-3.5 w-3/4 rounded"
                style={{ backgroundColor: "var(--adm-subtle)" }}
              />
              <div
                className="h-2.5 w-1/2 rounded"
                style={{ backgroundColor: "var(--adm-subtle)" }}
              />
            </div>
          </div>
          <div
            className="h-6 w-20 rounded-full shrink-0"
            style={{ backgroundColor: "var(--adm-subtle)" }}
          />
          <div
            className="hidden sm:block h-3.5 w-24 rounded shrink-0"
            style={{ backgroundColor: "var(--adm-subtle)" }}
          />
        </div>
      ))}
    </div>
  );
}

/* ── 11. AdminSelect (Custom Evergreen Dropdown powered by Radix Select) ─── */
const EMPTY_SENTINEL = "__adm_select_empty__";

export interface AdminSelectOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

export function AdminSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  size = "md",
  leadingIcon,
  disabled = false,
  ariaLabel,
  ariaInvalid,
  className,
}: {
  id?: string;
  value: string;
  onValueChange: (nextValue: string) => void;
  options: AdminSelectOption[];
  placeholder?: string;
  size?: "sm" | "md";
  leadingIcon?: React.ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  className?: string;
}) {
  const encodedValue = value === "" ? EMPTY_SENTINEL : value;

  const grouped = React.useMemo(() => {
    const hasGroups = options.some((o) => Boolean(o.group));
    if (!hasGroups) return null;
    const map = new Map<string, AdminSelectOption[]>();
    for (const opt of options) {
      const key = opt.group || "Other";
      const list = map.get(key) || [];
      list.push(opt);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [options]);

  const handleValueChange = (next: string) => {
    onValueChange(next === EMPTY_SENTINEL ? "" : next);
  };

  return (
    <SelectPrimitive.Root
      value={encodedValue}
      onValueChange={handleValueChange}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        className={cn(
          "adm-select-trigger",
          size === "sm" && "adm-select-sm",
          className,
        )}
      >
        <span className="inline-flex items-center gap-2 min-w-0 truncate">
          {leadingIcon && (
            <span
              className="shrink-0 inline-flex items-center"
              style={{ color: "var(--adm-text-secondary)" }}
              aria-hidden="true"
            >
              {leadingIcon}
            </span>
          )}
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown
            className="h-4 w-4 shrink-0"
            style={{ color: "var(--adm-text-secondary)" }}
            aria-hidden="true"
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          align="start"
          className="adm-select-content overflow-hidden max-h-72 min-w-[var(--radix-select-trigger-width)]"
        >
          <SelectPrimitive.Viewport className="p-1.5">
            {grouped
              ? grouped.map(([groupName, groupOpts], gIdx) => (
                  <SelectPrimitive.Group key={groupName}>
                    {gIdx > 0 && (
                      <SelectPrimitive.Separator
                        className="my-1.5 h-px"
                        style={{ backgroundColor: "var(--adm-border)" }}
                      />
                    )}
                    <SelectPrimitive.Label
                      className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: "var(--adm-text-secondary)" }}
                    >
                      {groupName}
                    </SelectPrimitive.Label>
                    {groupOpts.map((opt) => (
                      <SelectPrimitive.Item
                        key={`${groupName}-${opt.value}`}
                        value={opt.value === "" ? EMPTY_SENTINEL : opt.value}
                        disabled={opt.disabled}
                        className="adm-select-item"
                      >
                        <span
                          className="absolute left-2.5 flex h-3.5 w-3.5 items-center justify-center"
                          style={{ color: "var(--adm-accent)" }}
                        >
                          <SelectPrimitive.ItemIndicator>
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          </SelectPrimitive.ItemIndicator>
                        </span>
                        <SelectPrimitive.ItemText>
                          {opt.label}
                        </SelectPrimitive.ItemText>
                      </SelectPrimitive.Item>
                    ))}
                  </SelectPrimitive.Group>
                ))
              : options.map((opt) => (
                  <SelectPrimitive.Item
                    key={opt.value === "" ? EMPTY_SENTINEL : opt.value}
                    value={opt.value === "" ? EMPTY_SENTINEL : opt.value}
                    disabled={opt.disabled}
                    className="adm-select-item"
                  >
                    <span
                      className="absolute left-2.5 flex h-3.5 w-3.5 items-center justify-center"
                      style={{ color: "var(--adm-accent)" }}
                    >
                      <SelectPrimitive.ItemIndicator>
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </SelectPrimitive.ItemIndicator>
                    </span>
                    <SelectPrimitive.ItemText>
                      {opt.label}
                    </SelectPrimitive.ItemText>
                  </SelectPrimitive.Item>
                ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

/* ── 12. AdminSwitch (Crisp Evergreen Toggle Switch) ─────────────────────── */
export function AdminSwitch({
  id,
  checked,
  onCheckedChange,
  disabled = false,
  ariaLabel,
  className,
}: {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <SwitchPrimitive.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(className)}
    >
      <SwitchPrimitive.Thumb />
    </SwitchPrimitive.Root>
  );
}
