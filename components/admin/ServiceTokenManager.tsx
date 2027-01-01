"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  EyeOff,
  Key,
  Plus,
  Power,
  RefreshCw,
  Terminal,
  Trash2,
  XCircle,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AdminAlert,
  AdminBadge,
  AdminButton,
  AdminConfirmDialog,
  AdminEmptyState,
  AdminField,
  AdminPanel,
  AdminSelect,
  AdminSkeletonRows,
} from "@/components/admin/ui/AdminPrimitives";

interface ServiceTokenItem {
  id: string;
  name: string;
  tokenHint: string;
  description: string | null;
  expiresAt: string | null;
  lastUsedAt: string | null;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  isExpired: boolean;
  daysUntilExpiration: number | null;
}

export function ServiceTokenManager() {
  const [tokens, setTokens] = useState<ServiceTokenItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "danger";
    text: string;
  } | null>(null);

  // Generator form state
  const [tokenName, setTokenName] = useState("");
  const [tokenDesc, setTokenDesc] = useState("");
  const [expiresIn, setExpiresIn] = useState("30d");
  const [customDate, setCustomDate] = useState("");

  // One-time reveal modal state
  const [newlyCreatedToken, setNewlyCreatedToken] = useState<{
    token: string;
    name: string;
    expiresAt: string | null;
  } | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isCurlCopied, setIsCurlCopied] = useState(false);

  // Revoke confirmation dialog state
  const [revokeTarget, setRevokeTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [revoking, setRevoking] = useState(false);

  // Live test state
  const [testingTokenId, setTestingTokenId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    data?: any;
    error?: string;
  } | null>(null);

  const fetchTokens = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/admin/service-tokens");
      if (res.ok) {
        const data = await res.json();
        setTokens(data.tokens || []);
      } else {
        const err = await res.json();
        setMessage({
          type: "danger",
          text: err.error || "Failed to load service tokens",
        });
      }
    } catch {
      setMessage({ type: "danger", text: "Network error loading tokens" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTokens();
  }, []);

  const handleGenerateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenName.trim()) {
      setMessage({ type: "danger", text: "Please enter a token name." });
      return;
    }

    setIsGenerating(true);
    setMessage(null);
    const payloadExpiry = expiresIn === "custom" ? customDate : expiresIn;

    try {
      const res = await fetch("/api/admin/service-tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: tokenName.trim(),
          description: tokenDesc.trim() || undefined,
          expiresIn: payloadExpiry,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setNewlyCreatedToken({
          token: data.token,
          name: data.tokenRecord.name,
          expiresAt: data.tokenRecord.expiresAt,
        });
        setIsCopied(false);
        setIsCurlCopied(false);
        setTokenName("");
        setTokenDesc("");
        setExpiresIn("30d");
        setCustomDate("");
        fetchTokens();
      } else {
        setMessage({
          type: "danger",
          text: data.error || "Failed to generate service token",
        });
      }
    } catch {
      setMessage({ type: "danger", text: "Network error generating token" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyToken = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  const handleCopyCurl = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCurlCopied(true);
    setTimeout(() => setIsCurlCopied(false), 2500);
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/service-tokens/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      if (res.ok) {
        fetchTokens();
      } else {
        const err = await res.json().catch(() => ({}));
        if (res.status === 404) {
          fetchTokens();
          setMessage({
            type: "danger",
            text: "This token was already removed. Refreshing list…",
          });
        } else {
          setMessage({
            type: "danger",
            text: err.error || "Failed to update token",
          });
        }
      }
    } catch {
      setMessage({ type: "danger", text: "Error updating token status" });
    }
  };

  const confirmDeleteToken = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      const res = await fetch(`/api/admin/service-tokens/${revokeTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setMessage({
          type: "success",
          text: `Service token "${revokeTarget.name}" was permanently revoked.`,
        });
        setRevokeTarget(null);
        fetchTokens();
      } else {
        const err = await res.json().catch(() => ({}));
        setMessage({
          type: "danger",
          text: err.error || "Failed to delete token",
        });
      }
    } catch {
      setMessage({ type: "danger", text: "Error deleting token" });
    } finally {
      setRevoking(false);
    }
  };

  const handleTestLiveToken = async (rawToken: string) => {
    setTestingTokenId("modal");
    setTestResult(null);
    try {
      const res = await fetch(
        `/api/service/verify?token=${encodeURIComponent(rawToken)}`,
        { headers: { Authorization: `Bearer ${rawToken}` } },
      );
      const data = await res.json();
      setTestResult({
        success: res.ok,
        data: res.ok ? data : undefined,
        error: !res.ok ? data.error || "Verification failed" : undefined,
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        error: err.message || "Failed to connect to verification endpoint",
      });
    } finally {
      setTestingTokenId(null);
    }
  };

  return (
    <div className="space-y-5">
      {message && <AdminAlert variant={message.type}>{message.text}</AdminAlert>}

      {/* Token Generator */}
      <AdminPanel
        title="Generate Service Token"
        description="Create a workspace API token with an optional expiration for background scripts and automated publishing."
        actions={<AdminBadge variant="info">Machine-to-Machine Auth</AdminBadge>}
      >
        <form onSubmit={handleGenerateToken} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AdminField id="tokenName" label="Service / Token Name" required>
              <input
                id="tokenName"
                placeholder="e.g. Search Indexer, Automated Sync"
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                disabled={isGenerating}
                required
                className="adm-input"
              />
            </AdminField>

            <AdminField id="expiresIn" label="Expiration">
              <AdminSelect
                id="expiresIn"
                ariaLabel="Token expiration"
                value={expiresIn}
                onValueChange={setExpiresIn}
                disabled={isGenerating}
                className="w-full"
                options={[
                  { value: "7d", label: "7 Days (Short-lived)" },
                  { value: "30d", label: "30 Days (Recommended)" },
                  { value: "90d", label: "90 Days (Quarterly)" },
                  { value: "1y", label: "1 Year (Long-lived)" },
                  { value: "never", label: "Never (No Expiration)" },
                  { value: "custom", label: "Custom Date…" },
                ]}
              />
            </AdminField>
          </div>

          {expiresIn === "custom" && (
            <AdminField id="customDate" label="Custom Expiration Date" required>
              <input
                id="customDate"
                type="datetime-local"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                required
                className="adm-input max-w-sm"
              />
            </AdminField>
          )}

          <AdminField
            id="tokenDesc"
            label="Description & Purpose"
            optional
          >
            <input
              id="tokenDesc"
              placeholder="e.g. Daily content publishing via CLI"
              value={tokenDesc}
              onChange={(e) => setTokenDesc(e.target.value)}
              disabled={isGenerating}
              className="adm-input"
            />
          </AdminField>

          <div className="flex justify-end pt-1">
            <AdminButton
              type="submit"
              variant="primary"
              loading={isGenerating}
              disabled={!tokenName.trim()}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Generate service token
            </AdminButton>
          </div>
        </form>
      </AdminPanel>

      {/* Active Service Tokens Table */}
      <AdminPanel
        title={`Active Service Tokens (${tokens.length})`}
        description="Monitor usage, pause access, or permanently revoke existing API tokens."
        noPadding
        actions={
          <AdminButton
            variant="outline"
            size="sm"
            onClick={fetchTokens}
            loading={isLoading}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </AdminButton>
        }
      >
        {isLoading && tokens.length === 0 ? (
          <div className="p-4">
            <AdminSkeletonRows rows={3} />
          </div>
        ) : tokens.length === 0 ? (
          <div className="p-5">
            <AdminEmptyState
              kind="empty"
              icon={<Key className="h-5 w-5" />}
              title="No service tokens yet"
              description="Generate a token above to authenticate automated scripts or external integrations."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Service / Token</th>
                  <th>Identifier</th>
                  <th>Status</th>
                  <th>Expiration</th>
                  <th>Last Used</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => (
                  <tr key={token.id}>
                    <td>
                      <div className="font-semibold" style={{ color: "var(--adm-text)" }}>
                        {token.name}
                      </div>
                      {token.description && (
                        <div
                          className="text-[12.5px] truncate max-w-xs"
                          style={{ color: "var(--adm-text-secondary)" }}
                        >
                          {token.description}
                        </div>
                      )}
                      <div
                        className="text-[11.5px] mt-0.5"
                        style={{ color: "var(--adm-text-secondary)" }}
                      >
                        Created {format(new Date(token.createdAt), "MMM d, yyyy")}
                      </div>
                    </td>
                    <td>
                      <code
                        className="px-2 py-1 rounded text-[12px] font-mono font-semibold"
                        style={{
                          backgroundColor: "var(--adm-subtle)",
                          color: "var(--adm-accent)",
                        }}
                      >
                        {token.tokenHint}
                      </code>
                    </td>
                    <td>
                      {!token.isActive ? (
                        <AdminBadge variant="neutral">Paused</AdminBadge>
                      ) : token.isExpired ? (
                        <AdminBadge variant="danger">Expired</AdminBadge>
                      ) : token.daysUntilExpiration !== null &&
                        token.daysUntilExpiration <= 5 ? (
                        <AdminBadge variant="warning">
                          Expiring ({token.daysUntilExpiration}d)
                        </AdminBadge>
                      ) : (
                        <AdminBadge variant="success" dot>
                          Active
                        </AdminBadge>
                      )}
                    </td>
                    <td>
                      {token.expiresAt ? (
                        <div className="text-[12.5px]">
                          <div className="font-medium adm-num">
                            {format(new Date(token.expiresAt), "MMM d, yyyy")}
                          </div>
                          <div
                            className="text-[11.5px]"
                            style={{ color: "var(--adm-text-secondary)" }}
                          >
                            {token.isExpired
                              ? `Expired ${formatDistanceToNow(new Date(token.expiresAt))} ago`
                              : `In ${formatDistanceToNow(new Date(token.expiresAt))}`}
                          </div>
                        </div>
                      ) : (
                        <span
                          className="text-[12.5px] font-medium"
                          style={{ color: "var(--adm-info-text)" }}
                        >
                          No expiration
                        </span>
                      )}
                    </td>
                    <td>
                      {token.lastUsedAt ? (
                        <span className="text-[12.5px] font-medium">
                          {formatDistanceToNow(new Date(token.lastUsedAt))} ago
                        </span>
                      ) : (
                        <span
                          className="text-[12.5px]"
                          style={{ color: "var(--adm-text-secondary)" }}
                        >
                          Never used
                        </span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <AdminButton
                          variant="ghost"
                          size="icon"
                          aria-label={
                            token.isActive
                              ? `Deactivate ${token.name}`
                              : `Activate ${token.name}`
                          }
                          title={
                            token.isActive ? "Deactivate token" : "Activate token"
                          }
                          onClick={() =>
                            handleToggleActive(token.id, token.isActive)
                          }
                        >
                          <Power
                            className="h-4 w-4"
                            style={{
                              color: token.isActive
                                ? "var(--adm-success-text)"
                                : "var(--adm-text-secondary)",
                            }}
                          />
                        </AdminButton>
                        <AdminButton
                          variant="ghost"
                          size="icon"
                          aria-label={`Revoke ${token.name}`}
                          title="Revoke and delete token"
                          onClick={() =>
                            setRevokeTarget({ id: token.id, name: token.name })
                          }
                        >
                          <Trash2
                            className="h-4 w-4"
                            style={{ color: "var(--adm-danger-text)" }}
                          />
                        </AdminButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>

      {/* Usage Documentation */}
      <AdminPanel
        title="API Usage Examples"
        description="Send your service token via Authorization: Bearer <token> or X-Service-Token header."
      >
        <Tabs defaultValue="curl" className="w-full">
          <TabsList className="mb-3">
            <TabsTrigger value="curl" className="gap-1.5">
              <Terminal className="w-3.5 h-3.5" />
              cURL
            </TabsTrigger>
            <TabsTrigger value="js" className="gap-1.5">
              <Code2 className="w-3.5 h-3.5" />
              Node.js
            </TabsTrigger>
            <TabsTrigger value="python" className="gap-1.5">
              <Code2 className="w-3.5 h-3.5" />
              Python
            </TabsTrigger>
          </TabsList>

          <TabsContent value="curl">
            <div
              className="rounded-lg p-4 font-mono text-xs overflow-x-auto"
              style={{ backgroundColor: "#111A17", color: "#E7F2EC" }}
            >
              <pre className="m-0">{`# Verify token
curl -X GET "https://www.supplementdecoded.com/api/service/verify" \\
  -H "Authorization: Bearer YOUR_SERVICE_TOKEN"

# Create or update an article
curl -X POST "https://www.supplementdecoded.com/api/blog/posts" \\
  -H "Authorization: Bearer YOUR_SERVICE_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"title":"New Monograph","slug":"new-monograph","content":"<p>Body</p>"}'`}</pre>
            </div>
          </TabsContent>

          <TabsContent value="js">
            <div
              className="rounded-lg p-4 font-mono text-xs overflow-x-auto"
              style={{ backgroundColor: "#111A17", color: "#E7F2EC" }}
            >
              <pre className="m-0">{`const res = await fetch("https://www.supplementdecoded.com/api/blog/posts", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.SUPPLEMENT_SERVICE_TOKEN}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ title: "New Monograph", slug: "new-monograph", content: "<p>Body</p>" }),
});`}</pre>
            </div>
          </TabsContent>

          <TabsContent value="python">
            <div
              className="rounded-lg p-4 font-mono text-xs overflow-x-auto"
              style={{ backgroundColor: "#111A17", color: "#E7F2EC" }}
            >
              <pre className="m-0">{`import os, requests

res = requests.post(
    "https://www.supplementdecoded.com/api/blog/posts",
    headers={"Authorization": f"Bearer {os.getenv('SUPPLEMENT_SERVICE_TOKEN')}"},
    json={"title": "New Monograph", "slug": "new-monograph", "content": "<p>Body</p>"},
)`}</pre>
            </div>
          </TabsContent>
        </Tabs>
      </AdminPanel>

      {/* One-time reveal dialog */}
      <Dialog
        open={!!newlyCreatedToken}
        onOpenChange={(open) => {
          if (!open) {
            setNewlyCreatedToken(null);
            setTestResult(null);
          }
        }}
      >
        <DialogContent
          className="sm:max-w-xl"
          style={{
            backgroundColor: "var(--adm-surface)",
            borderColor: "var(--adm-border)",
            borderRadius: "var(--adm-radius-dialog)",
            color: "var(--adm-text)",
          }}
        >
          <DialogHeader>
            <DialogTitle style={{ color: "var(--adm-text)" }}>
              Service Token Generated
            </DialogTitle>
            <DialogDescription style={{ color: "var(--adm-text-secondary)" }}>
              Copy this token now. You will not be able to view it again after closing
              this dialog.
            </DialogDescription>
          </DialogHeader>

          {newlyCreatedToken && (
            <div className="space-y-4 py-2">
              <AdminField label={`Token (${newlyCreatedToken.name})`}>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={newlyCreatedToken.token}
                    className="adm-input font-mono text-xs select-all"
                  />
                  <AdminButton
                    variant="primary"
                    onClick={() => handleCopyToken(newlyCreatedToken.token)}
                    className="shrink-0"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-4 w-4" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy
                      </>
                    )}
                  </AdminButton>
                </div>
              </AdminField>

              <div
                className="text-xs flex items-center gap-1.5"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {newlyCreatedToken.expiresAt
                  ? `Expires ${format(new Date(newlyCreatedToken.expiresAt), "PPPP")}`
                  : "No expiration date"}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-semibold flex items-center gap-1"
                    style={{ color: "var(--adm-text-secondary)" }}
                  >
                    <Terminal className="h-3.5 w-3.5" />
                    Quick test command
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const origin =
                        typeof window !== "undefined"
                          ? window.location.origin
                          : "https://www.supplementdecoded.com";
                      handleCopyCurl(
                        `curl -H "Authorization: Bearer ${newlyCreatedToken.token}" ${origin}/api/service/verify`,
                      );
                    }}
                    className="text-xs font-medium hover:underline flex items-center gap-1"
                    style={{ color: "var(--adm-accent)" }}
                  >
                    {isCurlCopied ? (
                      <>
                        <Check className="h-3 w-3" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy command
                      </>
                    )}
                  </button>
                </div>
                <div
                  className="p-2.5 rounded-lg font-mono text-[11px] overflow-x-auto"
                  style={{ backgroundColor: "#111A17", color: "#E7F2EC" }}
                >
                  <code>{`curl -H "Authorization: Bearer ${newlyCreatedToken.token}" ${typeof window !== "undefined" ? window.location.origin : "https://www.supplementdecoded.com"}/api/service/verify`}</code>
                </div>
              </div>

              <div>
                <AdminButton
                  variant="outline"
                  size="sm"
                  loading={testingTokenId === "modal"}
                  onClick={() => handleTestLiveToken(newlyCreatedToken.token)}
                  className="w-full"
                >
                  <Activity className="h-3.5 w-3.5" />
                  Live ping verification endpoint
                </AdminButton>

                {testResult && (
                  <div className="mt-2">
                    <AdminAlert
                      variant={testResult.success ? "success" : "danger"}
                    >
                      {testResult.success ? (
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4" />
                          Token verified and ready for API requests.
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          <XCircle className="h-4 w-4" />
                          {testResult.error}
                        </span>
                      )}
                    </AdminAlert>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="sm:justify-between pt-2 gap-2">
            <span
              className="text-[11.5px] flex items-center gap-1.5"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              <EyeOff className="h-3.5 w-3.5" />
              Never commit service tokens to source control.
            </span>
            <AdminButton
              variant="primary"
              onClick={() => {
                setNewlyCreatedToken(null);
                setTestResult(null);
              }}
            >
              Done
            </AdminButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke confirmation dialog */}
      <AdminConfirmDialog
        open={!!revokeTarget}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title="Revoke service token?"
        description={
          revokeTarget ? (
            <>
              Permanently revoke <strong>{revokeTarget.name}</strong>? External
              services using this token will lose access immediately.
            </>
          ) : null
        }
        confirmLabel="Revoke token"
        destructive
        loading={revoking}
        onConfirm={confirmDeleteToken}
      />
    </div>
  );
}
