"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  Loader2,
  ShieldCheck,
  Store,
  UserPlus,
  Users,
} from "lucide-react";
import { Stagger, StaggerItem } from "@/components/motion/primitives";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { AddRestaurantDialog } from "@/components/admin/add-restaurant-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  formatNumber,
  formatRestaurantDateTime,
} from "@/lib/utils/format";
import type {
  AdminPilotBranch,
  AdminUser,
  BranchSummary,
} from "@/lib/api/schemas";

/**
 * Inline form schema. Server still re-validates everything; this is for
 * fast user feedback only. Note `delivery_mode = "manual"` requires an
 * explicit confirmation that the admin will hand off credentials in
 * person — to discourage habitually skipping the email-with-password
 * delivery path.
 */
const onboardSchema = z
  .object({
    email: z.string().email("Enter a valid email"),
    name: z.string().optional(),
    delivery_mode: z.enum(["email", "manual"]),
  })
  .refine(
    (d) => d.delivery_mode !== "manual" || (d.email && d.email.length > 0),
    { path: ["email"], message: "Email is required for manual delivery too" },
  );

type OnboardValues = z.infer<typeof onboardSchema>;

interface InviteResponse {
  invited: boolean;
  email: string;
  role: string;
  branch_id?: number | string | null;
  delivery_mode: "email" | "manual";
  temporary_password?: string;
}

async function callOnboard(branchId: number, values: OnboardValues): Promise<InviteResponse> {
  const res = await fetch("/api/admin/users-proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: values.email,
      name: values.name,
      role: "business",
      branch_id: branchId,
      delivery_mode: values.delivery_mode,
    }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail || body?.error || "Onboarding failed");
  }
  return res.json();
}

async function fetchPilotMembership(): Promise<{
  branches: AdminPilotBranch[];
  baseline_ids: number[];
}> {
  const res = await fetch("/api/admin/branches-proxy");
  if (!res.ok) throw new Error(`Pilot membership lookup failed (${res.status})`);
  return res.json();
}

async function removePilotBranch(branchId: number) {
  const res = await fetch(`/api/admin/branches-proxy/${branchId}`, { method: "DELETE" });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((body && (body.detail || body.error)) || `Remove failed (${res.status})`);
  }
  return body;
}

export function RestaurantsClient({
  branches,
  initialUsers,
}: {
  branches: BranchSummary[];
  initialUsers: AdminUser[];
}) {
  // Bucket operator users by branch_id once. Re-derived from initialUsers
  // so the page can be force-dynamic without holding stale data.
  const operatorsByBranch = useMemo(() => {
    const out: Record<string, AdminUser[]> = {};
    for (const u of initialUsers) {
      if (u.role !== "business" || !u.branch_id) continue;
      const key = String(u.branch_id);
      (out[key] ||= []).push(u);
    }
    return out;
  }, [initialUsers]);

  // Pilot membership lookup runs once on the client so we know which rows
  // came from the dynamic admin-added set (and can therefore be removed)
  // versus the immutable baseline pilot.
  const membership = useQuery({
    queryKey: ["admin-branches"],
    queryFn: fetchPilotMembership,
    staleTime: 30_000,
  });
  const sourceById = useMemo(() => {
    const out = new Map<number, AdminPilotBranch>();
    for (const b of membership.data?.branches || []) out.set(b.branch_id, b);
    return out;
  }, [membership.data]);

  return (
    <div className="space-y-4">
      <div className="surface flex flex-col items-start justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25">
            <Store className="size-5" />
          </span>
          <p className="text-sm text-muted-foreground">
            <span className="text-base font-semibold tabular-nums text-foreground">
              {branches.length}
            </span>{" "}
            pilot {branches.length === 1 ? "restaurant" : "restaurants"}
            {membership.data?.branches?.some((b) => b.source === "dynamic")
              ? ` · ${membership.data.branches.filter((b) => b.source === "dynamic").length} added by admins`
              : ""}
          </p>
        </div>
        <AddRestaurantDialog />
      </div>

      {branches.length === 0 ? (
        <div className="surface flex flex-col items-center justify-center gap-3 rounded-2xl border-dashed py-14 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
            <Store className="size-6" />
          </span>
          <p className="text-sm font-medium">No restaurants yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Click <span className="font-medium text-foreground">Add restaurant</span> to enable MIA
            for one.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop — full dense table */}
          <Card className="surface hidden overflow-hidden rounded-2xl md:block">
            <CardContent className="px-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[260px]">Restaurant</TableHead>
                      <TableHead className="w-[110px]">Pilot</TableHead>
                      <TableHead>Timezone</TableHead>
                      <TableHead className="text-right">Customers</TableHead>
                      <TableHead className="text-right">Orders 7d</TableHead>
                      <TableHead>Operators</TableHead>
                      <TableHead>Last decision</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {branches.map((b) => {
                      const operators = operatorsByBranch[String(b.branch_id)] || [];
                      return (
                        <BranchRow
                          key={b.branch_id}
                          branch={b}
                          operators={operators}
                          pilotMeta={sourceById.get(b.branch_id) || null}
                        />
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Mobile — stacked card list */}
          <Stagger className="grid gap-3 md:hidden" gap={0.06}>
            {branches.map((b) => {
              const operators = operatorsByBranch[String(b.branch_id)] || [];
              return (
                <StaggerItem key={b.branch_id}>
                  <BranchCard
                    branch={b}
                    operators={operators}
                    pilotMeta={sourceById.get(b.branch_id) || null}
                  />
                </StaggerItem>
              );
            })}
          </Stagger>
        </>
      )}
    </div>
  );
}

function BranchCard({
  branch,
  operators,
  pilotMeta,
}: {
  branch: BranchSummary;
  operators: AdminUser[];
  pilotMeta: AdminPilotBranch | null;
}) {
  const isDynamic = pilotMeta?.source === "dynamic";
  return (
    <div className="surface card-lift rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <Store className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="line-clamp-1 font-semibold">{branch.name}</p>
            {isDynamic && (
              <Badge variant="outline" className="text-[10px]">
                added by admin
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            #{branch.branch_id} · {branch.timezone}
          </p>
        </div>
        <PilotToggle
          branchId={branch.branch_id}
          branchName={branch.name}
          isDynamic={isDynamic}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-border/60 bg-card/40 px-3 py-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Customers
          </p>
          <p className="text-base font-semibold tabular-nums">
            {formatNumber(branch.customer_count)}
          </p>
        </div>
        <div className="rounded-xl border border-border/60 bg-card/40 px-3 py-2">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Orders 7d
          </p>
          <p className="text-base font-semibold tabular-nums">
            {formatNumber(branch.orders_7d)}
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2 text-sm">
        <div className="flex items-start justify-between gap-3">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Operators
          </span>
          {operators.length === 0 ? (
            <Badge variant="outline" className="gap-1.5 text-muted-foreground">
              <Users className="size-3.5" />
              None
            </Badge>
          ) : (
            <div className="flex min-w-0 flex-col items-end gap-0.5 text-right">
              {operators.slice(0, 3).map((op) => (
                <span key={op.username} className="text-xs">
                  <span className="font-medium">{op.email}</span>
                  {!op.enabled && (
                    <Badge variant="destructive" className="ml-1.5 text-[10px]">
                      disabled
                    </Badge>
                  )}
                </span>
              ))}
              {operators.length > 3 && (
                <span className="text-xs text-muted-foreground">
                  +{operators.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Last decision
          </span>
          <span className="text-xs text-muted-foreground">
            {branch.last_decision_time
              ? formatRestaurantDateTime(branch.last_decision_time, branch.timezone)
              : "—"}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-border/50 pt-3">
        <OnboardOperatorDialog branch={branch} />
        <Button asChild size="sm" variant="ghost">
          <Link href={`/admin/branches/${branch.branch_id}`}>
            Open <ArrowRight className="ml-1 size-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function BranchRow({
  branch,
  operators,
  pilotMeta,
}: {
  branch: BranchSummary;
  operators: AdminUser[];
  pilotMeta: AdminPilotBranch | null;
}) {
  const isDynamic = pilotMeta?.source === "dynamic";
  return (
    <TableRow className="group">
      <TableCell>
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
            <Store className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="line-clamp-1 font-medium">{branch.name}</p>
              {isDynamic && (
                <Badge variant="outline" className="text-[10px]">
                  added by admin
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">#{branch.branch_id}</p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <PilotToggle
          branchId={branch.branch_id}
          branchName={branch.name}
          isDynamic={isDynamic}
        />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">{branch.timezone}</TableCell>
      <TableCell className="text-right tabular-nums">{formatNumber(branch.customer_count)}</TableCell>
      <TableCell className="text-right tabular-nums">{formatNumber(branch.orders_7d)}</TableCell>
      <TableCell>
        {operators.length === 0 ? (
          <Badge variant="outline" className="gap-1.5 text-muted-foreground">
            <Users className="size-3.5" />
            None
          </Badge>
        ) : (
          <div className="flex flex-col gap-0.5">
            {operators.slice(0, 3).map((op) => (
              <span key={op.username} className="text-xs">
                <span className="font-medium">{op.email}</span>
                {!op.enabled && (
                  <Badge variant="destructive" className="ml-1.5 text-[10px]">
                    disabled
                  </Badge>
                )}
              </span>
            ))}
            {operators.length > 3 && (
              <span className="text-xs text-muted-foreground">+{operators.length - 3} more</span>
            )}
          </div>
        )}
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        {branch.last_decision_time
          ? formatRestaurantDateTime(branch.last_decision_time, branch.timezone)
          : "—"}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1.5">
          <OnboardOperatorDialog branch={branch} />
          <Button asChild size="sm" variant="ghost">
            <Link href={`/admin/branches/${branch.branch_id}`}>
              Open <ArrowRight className="ml-1 size-3.5" />
            </Link>
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

/**
 * Inline "pilot enabled" switch for an existing branch row.
 *
 * - Baseline branches (the four hard-coded demo restaurants) render the
 *   switch as a *disabled* ON with a tooltip — they cannot be turned off
 *   from the API; the backend rejects DELETE for baseline ids.
 * - Admin-added (dynamic) branches render an interactive switch. Flipping
 *   it OFF calls `DELETE /api/admin/branches/{id}`, which sets
 *   `pilot_enabled = false` in `mia-branch-config-{env}`. The row will then
 *   disappear from the table on the next refetch (we surface this in the
 *   confirmation prompt so the admin isn't surprised by the row vanishing).
 *
 * Toggling ON for an existing row is a no-op (the row is only here because
 * pilot_enabled is already true). Re-enabling a previously-removed branch
 * is done from the "Add restaurant" dialog above — same backend POST path,
 * which is idempotent and re-uses the existing display_name + added_by.
 */
function PilotToggle({
  branchId,
  branchName,
  isDynamic,
}: {
  branchId: number;
  branchName: string;
  isDynamic: boolean;
}) {
  const qc = useQueryClient();
  const remove = useMutation({
    mutationFn: () => removePilotBranch(branchId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-branches"] });
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
      toast.success("Pilot disabled", {
        description: `${branchName} (#${branchId}) is no longer in MIA's pilot scope. Operator users keep working; no new campaigns generated.`,
      });
    },
    onError: (err) =>
      toast.error("Could not disable pilot", {
        description: err instanceof Error ? err.message : String(err),
      }),
  });

  if (!isDynamic) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex items-center gap-2">
            <Switch checked disabled aria-label="Baseline pilot branch" />
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Active
            </span>
          </span>
        </TooltipTrigger>
        <TooltipContent side="top">
          Baseline pilot — always active. To remove this branch, edit
          <span className="ml-1 font-mono">_BASELINE_PILOT_BRANCH_IDS</span> in
          the API source.
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Switch
        checked={!remove.isPending}
        disabled={remove.isPending}
        aria-label={`Pilot active for ${branchName}`}
        onCheckedChange={(next) => {
          if (next) return;
          if (
            confirm(
              `Disable MIA pilot for ${branchName} (#${branchId})?\n\n` +
                `The branch will disappear from the operator UI and no new ` +
                `campaigns will be generated. You can re-enable it any time ` +
                `from "Add restaurant" using the same branch id.`,
            )
          ) {
            remove.mutate();
          }
        }}
      />
      <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
        {remove.isPending ? "Disabling…" : "Active"}
      </span>
      {remove.isPending && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
    </span>
  );
}

function OnboardOperatorDialog({ branch }: { branch: BranchSummary }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [credentials, setCredentials] = useState<InviteResponse | null>(null);
  const form = useForm<OnboardValues>({
    resolver: zodResolver(onboardSchema),
    defaultValues: {
      email: defaultOperatorEmail(branch),
      name: defaultOperatorName(branch),
      delivery_mode: "manual",
    },
  });

  const onboard = useMutation({
    mutationFn: (values: OnboardValues) => callOnboard(branch.branch_id, values),
    onSuccess: (resp) => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      if (resp.delivery_mode === "manual") {
        // Surface credentials in a dedicated panel; do NOT close the dialog
        // until the admin has acknowledged copying them.
        setCredentials(resp);
        toast.success("Operator account created", {
          description: "Copy the temporary password before closing this dialog.",
        });
      } else {
        setOpen(false);
        form.reset();
        toast.success("Invitation sent", {
          description: "The operator will receive an email with a temporary password.",
        });
      }
    },
    onError: (err) => {
      toast.error("Onboarding failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    },
  });

  function reset() {
    setOpen(false);
    setCredentials(null);
    form.reset({
      email: defaultOperatorEmail(branch),
      name: defaultOperatorName(branch),
      delivery_mode: "manual",
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o && credentials) {
          // Block closing while creds are visible — operator copy is a
          // one-time event; we never store the temp password server-side.
          toast.warning("Copy the temporary password first", {
            description: "Once this dialog closes the password cannot be retrieved.",
          });
          return;
        }
        if (!o) reset();
        else setOpen(true);
      }}
    >
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <UserPlus className="mr-1 size-3.5" />
        Onboard operator
      </Button>
      <DialogContent className="sm:max-w-md">
        {credentials ? (
          <CredentialsPanel credentials={credentials} branch={branch} onDone={reset} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Onboard operator for {branch.name}</DialogTitle>
              <DialogDescription>
                Creates a Cognito user scoped to branch #{branch.branch_id} and assigns the
                <span className="font-medium"> BusinessUsers</span> group.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((v) => onboard.mutate(v))}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Operator email</FormLabel>
                      <FormControl>
                        <Input type="email" autoComplete="off" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormDescription>Shown on the operator's dashboard.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="delivery_mode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Credential delivery</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="manual">
                            Generate now and show me (one-time)
                          </SelectItem>
                          <SelectItem value="email">
                            Email a temporary password to the operator
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Manual mode is best for live demos and on-site onboarding. Choose email
                        when the operator should set their own password.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={onboard.isPending}>
                    {onboard.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {onboard.isPending ? "Creating account…" : "Create operator account"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CredentialsPanel({
  credentials,
  branch,
  onDone,
}: {
  credentials: InviteResponse;
  branch: BranchSummary;
  onDone: () => void;
}) {
  const tempPassword = credentials.temporary_password || "";
  const [copied, setCopied] = useState<"email" | "password" | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);

  async function copy(value: string, key: "email" | "password") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    } catch {
      toast.error("Copy failed", {
        description: "Your browser blocked clipboard access. Select the text manually.",
      });
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
          Operator account ready
        </DialogTitle>
        <DialogDescription>
          Hand these credentials to the operator for {branch.name}. The password is shown
          here exactly once — there is no way to retrieve it again later.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3">
        <CredentialRow
          label="Email / username"
          value={credentials.email}
          onCopy={() => copy(credentials.email, "email")}
          copied={copied === "email"}
        />
        <CredentialRow
          label="Temporary password"
          value={tempPassword}
          mono
          onCopy={() => copy(tempPassword, "password")}
          copied={copied === "password"}
        />
        <p className="text-xs text-muted-foreground">
          The password is permanent — the operator can sign in immediately at{" "}
          <span className="font-mono">{typeof window !== "undefined" ? window.location.origin : "/login"}/login</span>{" "}
          and change it from Settings any time.
        </p>
        <label className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
          />
          <span>
            I have copied or otherwise saved these credentials. I understand they will not be
            shown again.
          </span>
        </label>
      </div>

      <DialogFooter>
        <Button onClick={onDone} disabled={!acknowledged}>
          Done — close this dialog
        </Button>
      </DialogFooter>
    </>
  );
}

function CredentialRow({
  label,
  value,
  mono,
  onCopy,
  copied,
}: {
  label: string;
  value: string;
  mono?: boolean;
  onCopy: () => void;
  copied: boolean;
}) {
  return (
    <div className="rounded-xl border border-border bg-muted/30 p-3">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <code className={`break-all text-sm ${mono ? "font-mono" : ""}`}>{value || "—"}</code>
        <Button size="sm" variant="ghost" onClick={onCopy}>
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          <span className="ml-1 text-xs">{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>
    </div>
  );
}

function defaultOperatorEmail(branch: BranchSummary): string {
  // Predictable but unique-per-branch suggestion. The admin can edit before
  // submitting; this just spares them typing for the common case.
  const slug = branch.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 16) || `branch${branch.branch_id}`;
  return `operator.${slug}@innowi.com`;
}

function defaultOperatorName(branch: BranchSummary): string {
  return `${branch.name} Operator`;
}
