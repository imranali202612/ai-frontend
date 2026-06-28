"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Tag,
  TriangleAlert,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface OrderingUrl {
  value: string | null;
  source: "online_order_prop" | null;
  status: "ok" | "missing" | "disabled" | "error";
  reason: string | null;
}

interface CouponSample {
  coupon_id: number;
  name: string;
  code: string;
}

interface OnlineCoupons {
  count: number;
  sample: CouponSample[];
  status: "ok" | "none_active" | "error";
}

interface Readiness {
  branch_id: string;
  branch_name?: string;
  ordering_url: OrderingUrl;
  online_coupons: OnlineCoupons;
  ready_to_launch: boolean;
  warnings: string[];
  coupon_source_error?: string;
  check_status?: "ok" | "stale_ok" | "transient";
  last_verified_at?: string;
}

const PROFILE_RETRY_MS = [
  5_000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000, 1_800_000,
] as const;

/**
 * Studio Settings -> Branch Profile.
 *
 * Tells the operator at a glance whether MIA can launch a campaign for
 * this branch today:
 *
 *  - Ordering URL row: green check + URL, OR red `Action required`
 *    with the reason from `online_order_prop` (URL + accept_online_order).
 *  - Active online coupons row: green count + sample names, OR amber
 *    "no active coupons" with a hint about what happens if launched
 *    anyway (brand-only message).
 *  - "Ready to launch" summary pill at the top so a quick glance
 *    tells the operator the overall state.
 *
 * Read-only — operators edit the underlying fields in their POS (we
 * don't write back to restaurant_db from MIA). The Refresh button
 * re-runs the readiness check after a POS change.
 */
function isTransientProfile(snapshot: Readiness | null, fetchError: string | null): boolean {
  if (fetchError) return true;
  if (!snapshot) return false;
  return (
    snapshot.ordering_url.status === "error" || snapshot.check_status === "transient"
  );
}

export function BranchProfileCard({ branchId }: { branchId: string | number }) {
  const [data, setData] = useState<Readiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const load = async (opts?: { background?: boolean }) => {
    const background = Boolean(opts?.background);
    if (!background) {
      setLoading(true);
      setError(null);
    } else {
      setRetrying(true);
    }
    try {
      const res = await fetch(
        `/api/proxy/branches/${encodeURIComponent(String(branchId))}/campaign-readiness`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const body = (await res.json()) as Readiness;
      setData(body);
      setError(null);
    } catch (e) {
      if (!background) {
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      if (!background) setLoading(false);
      setRetrying(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  useEffect(() => {
    if (!isTransientProfile(data, error)) return;
    const timers = PROFILE_RETRY_MS.map((ms) =>
      setTimeout(() => void load({ background: true }), ms),
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.ordering_url.status, data?.check_status, error, branchId]);

  const url = data?.ordering_url;
  const coupons = data?.online_coupons;
  const ready = Boolean(data?.ready_to_launch);
  const staleOk = data?.check_status === "stale_ok";
  const transient = isTransientProfile(data, error);

  return (
    <Card className="surface card-lift overflow-hidden rounded-2xl">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 border-b border-border/40 bg-muted/20">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <Globe className="size-4" />
          </span>
          <div>
            <CardTitle className="text-sm">Branch Profile</CardTitle>
            <CardDescription className="text-xs">
              Live snapshot from your POS used by every MIA campaign. Updated
              from <code className="text-[11px]">restaurant_db.branch</code> and{" "}
              <code className="text-[11px]">restaurant_db.coupon</code>.
            </CardDescription>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {data && !loading && (
            <Badge
              variant={ready ? "default" : transient ? "outline" : "destructive"}
              className={
                ready
                  ? staleOk
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                  : transient
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    : ""
              }
            >
              {ready
                ? staleOk
                  ? "Ready (cached)"
                  : "Ready to launch"
                : transient
                  ? retrying
                    ? "Reconnecting..."
                    : "Checking..."
                  : "Setup required"}
            </Badge>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void load()}
            disabled={loading || retrying}
            aria-label="Refresh branch profile"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        {loading && !data && !error && (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-border/60 bg-card/40 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <Skeleton className="mt-0.5 h-4 w-4 rounded-md" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32 rounded-md" />
                      <Skeleton className="h-3 w-48 rounded-md" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-28 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <Alert className="border-amber-500/30 bg-amber-500/10">
            <TriangleAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertTitle className="text-amber-700 dark:text-amber-300">
              {retrying ? "Reconnecting to your branch..." : "Could not check branch readiness"}
            </AlertTitle>
            <AlertDescription className="space-y-2 text-amber-700/90 dark:text-amber-300/90">
              <p>
                {error}. This is usually a brief database maintenance window — not a missing
                ordering URL.
              </p>
              <p className="text-xs">MIA retries automatically. You can also refresh manually.</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void load()}
                disabled={loading || retrying}
              >
                {retrying ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Checking again...
                  </>
                ) : (
                  "Check again"
                )}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {data && staleOk && (
          <Alert className="border-amber-500/30 bg-amber-500/10">
            <TriangleAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertTitle className="text-amber-700 dark:text-amber-300">Using last-known-good profile</AlertTitle>
            <AlertDescription className="text-amber-700/90 dark:text-amber-300/90">
              Database is in a short maintenance window. MIA is using your cached ordering URL
              {data.last_verified_at ? ` (last verified ${data.last_verified_at})` : ""}. Coupons
              were refreshed from the API.
            </AlertDescription>
          </Alert>
        )}

        {data && (
          <>
            {/* Online ordering URL row */}
            <div className="rounded-xl border border-border/60 bg-card/40 p-4 transition-colors hover:border-primary/20">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <Globe className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="font-medium">Online ordering URL</div>
                    {url?.status === "ok" && url.value ? (
                      <a
                        href={url.value}
                        target="_blank"
                        rel="noreferrer"
                        className="break-all text-xs text-primary underline-offset-2 hover:underline"
                      >
                        {url.value}
                        <ExternalLink className="ml-1 inline h-3 w-3" />
                      </a>
                    ) : (
                      <div className="text-xs text-muted-foreground">
                        Not configured
                      </div>
                    )}
                  </div>
                </div>
                {url?.status === "ok" ? (
                  <Badge
                    variant="outline"
                    className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Online ordering on
                  </Badge>
                ) : url?.status === "error" ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  >
                    <TriangleAlert className="mr-1 h-3 w-3" />
                    Check failed
                  </Badge>
                ) : url?.status === "disabled" ? (
                  <Badge variant="destructive">
                    <AlertCircle className="mr-1 h-3 w-3" />
                    Ordering off
                  </Badge>
                ) : (
                  <Badge variant="destructive">
                    <AlertCircle className="mr-1 h-3 w-3" />
                    Action required
                  </Badge>
                )}
              </div>
              {(url?.status === "missing" || url?.status === "disabled") && (
                <Alert variant="destructive" className="mt-3">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>MIA cannot launch campaigns for this branch</AlertTitle>
                  <AlertDescription>
                    {url?.reason ||
                      "This branch has no active online ordering URL. Set up online ordering in the POS, then tap Refresh."}
                  </AlertDescription>
                </Alert>
              )}
              {url?.status === "error" && url.reason && (
                <Alert className="mt-3 border-amber-500/30 bg-amber-500/10">
                  <TriangleAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <AlertTitle className="text-amber-700 dark:text-amber-300">
                    Could not verify URL
                  </AlertTitle>
                  <AlertDescription className="text-amber-700/90 dark:text-amber-300/90">
                    {url.reason}
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Active online coupons row */}
            <div className="rounded-xl border border-border/60 bg-card/40 p-4 transition-colors hover:border-primary/20">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <Tag className="mt-0.5 h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="font-medium">Active online coupons</div>
                    {coupons && coupons.count > 0 ? (
                      <div className="text-xs text-muted-foreground">
                        {coupons.count} coupon
                        {coupons.count === 1 ? "" : "s"} eligible for online
                        redemption today
                      </div>
                    ) : coupons?.status === "error" ? (
                      <div className="text-xs text-muted-foreground">
                        Could not read coupon catalog
                      </div>
                    ) : (
                      <div className="text-xs text-muted-foreground">
                        None — MIA will send brand-only messages without a
                        discount code
                      </div>
                    )}
                  </div>
                </div>
                {coupons && coupons.count > 0 ? (
                  <Badge
                    variant="outline"
                    className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    {coupons.count} active
                  </Badge>
                ) : coupons?.status === "error" ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  >
                    <TriangleAlert className="mr-1 h-3 w-3" />
                    Check failed
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  >
                    <TriangleAlert className="mr-1 h-3 w-3" />
                    Brand only
                  </Badge>
                )}
              </div>

              {coupons && coupons.sample.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-xs">
                  {coupons.sample.map((c) => (
                    <li
                      key={c.coupon_id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-2.5 py-1.5"
                    >
                      <span className="truncate">{c.name}</span>
                      <code className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                        {c.code}
                      </code>
                    </li>
                  ))}
                  {coupons.count > coupons.sample.length && (
                    <li className="text-[11px] text-muted-foreground">
                      ...and {coupons.count - coupons.sample.length} more
                    </li>
                  )}
                </ul>
              )}

              {coupons && coupons.count === 0 && coupons.status === "none_active" && (
                <Alert className="mt-3 border-amber-500/30 bg-amber-500/10">
                  <TriangleAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <AlertTitle className="text-amber-700 dark:text-amber-300">
                    No discount codes will be sent
                  </AlertTitle>
                  <AlertDescription className="text-amber-700/90 dark:text-amber-300/90">
                    MIA only uses coupons created in your POS with{" "}
                    <em>online redemption</em> enabled. Create at least one
                    online coupon to power offer-driven campaigns.
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Additional warnings (e.g. RDS lookup errors) */}
            {data.warnings && data.warnings.length > 0 && (
              <div className="text-xs text-muted-foreground">
                {data.warnings.map((w, i) => (
                  <div
                    key={i}
                    className="mt-1 flex items-start gap-1.5 rounded-lg bg-muted/50 px-2.5 py-1.5"
                  >
                    <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
