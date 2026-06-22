"use client";

import { useState } from "react";
import {
  Building2,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { Reveal, SpotlightCard } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminUser, BranchSummary } from "@/lib/api/schemas";

const inviteSchema = z
  .object({
    email: z.string().email("Enter a valid email"),
    name: z.string().optional(),
    phone_number: z.string().optional(),
    role: z.enum(["admin", "business"]),
    branch_id: z.string().optional(),
  })
  .refine((d) => d.role !== "business" || (d.branch_id && d.branch_id.length > 0), {
    path: ["branch_id"],
    message: "Pick a restaurant for business users",
  });

type InviteValues = z.infer<typeof inviteSchema>;

async function fetchUsers(): Promise<AdminUser[]> {
  const res = await fetch("/api/admin/users-proxy");
  if (!res.ok) throw new Error("Could not load users");
  return res.json();
}

async function inviteUser(values: InviteValues) {
  const res = await fetch("/api/admin/users-proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail || body?.error || "Invite failed");
  }
  return res.json();
}

async function removeUser(username: string) {
  const res = await fetch(`/api/admin/users-proxy?username=${encodeURIComponent(username)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.detail || body?.error || "Remove failed");
  }
  return res.json();
}

export function UsersClient({
  initialUsers,
  branches,
}: {
  initialUsers: AdminUser[];
  branches: BranchSummary[];
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const usersQuery = useQuery({
    queryKey: ["admin-users"],
    queryFn: fetchUsers,
    initialData: initialUsers,
  });

  const form = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", name: "", phone_number: "", role: "business", branch_id: branches[0]?.branch_id?.toString() || "" },
  });

  const invite = useMutation({
    mutationFn: inviteUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("Invitation sent", { description: "Operator added. They'll receive campaign approvals by email + SMS." });
      setOpen(false);
      form.reset();
    },
    onError: (err) => {
      toast.error("Invite failed", { description: err instanceof Error ? err.message : String(err) });
    },
  });

  const remove = useMutation({
    mutationFn: removeUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("Operator removed");
    },
    onError: (err) => {
      toast.error("Remove failed", { description: err instanceof Error ? err.message : String(err) });
    },
  });

  const users = usersQuery.data || [];
  const userCount = users.length;
  const branchName = (branchId?: string | null) => {
    if (!branchId) return null;
    const match = branches.find((b) => String(b.branch_id) === String(branchId));
    return match?.name ?? `#${branchId}`;
  };

  return (
    <div className="space-y-6">
      <Reveal direction="up">
        <SpotlightCard className="surface relative overflow-hidden rounded-3xl">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60">
            <div className="aurora-field" />
          </div>
          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-center gap-3.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25">
                <Users className="size-5" />
              </span>
              <div>
                <p className="flex items-baseline gap-2 text-2xl font-bold tabular-nums tracking-tight">
                  <span className="gradient-text-brand">
                    <CountUp value={userCount} />
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">
                    {userCount === 1 ? "user" : "users"} in the pool
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Cognito handles email delivery and password resets.
                </p>
              </div>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="shine">
                  <UserPlus className="mr-1.5 size-4" />
                  Invite user
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <span className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25">
                  <UserPlus className="size-5" />
                </span>
                <DialogTitle>Invite a new user</DialogTitle>
                <DialogDescription>
                  Cognito will send a temporary password by email. The user sets a final password on first sign-in.
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit((v) => invite.mutate(v))}
                  className="space-y-4"
                >
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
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
                        <FormLabel>Name (optional)</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone_number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone (for SMS approvals)</FormLabel>
                        <FormControl>
                          <Input type="tel" placeholder="(408) 555-1234" autoComplete="off" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="business">Business operator</SelectItem>
                            <SelectItem value="admin">Innowi admin</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {form.watch("role") === "business" && (
                    <FormField
                      control={form.control}
                      name="branch_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Restaurant</FormLabel>
                          <Select value={field.value || ""} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Pick a restaurant" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {branches.map((b) => (
                                <SelectItem key={b.branch_id} value={String(b.branch_id)}>
                                  {b.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  <DialogFooter>
                    <Button type="submit" className="shine" disabled={invite.isPending}>
                      {invite.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                      Send invite
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
            </Dialog>
          </div>
        </SpotlightCard>
      </Reveal>
      {userCount === 0 ? (
        <Reveal direction="up" delay={0.05}>
          <div className="surface flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border/70 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Users className="size-6" />
            </span>
            <div>
              <p className="font-semibold">No users yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Invite an Innowi admin or restaurant operator to get started.
              </p>
            </div>
            <Button className="shine" onClick={() => setOpen(true)}>
              <UserPlus className="mr-1.5 size-4" />
              Invite user
            </Button>
          </div>
        </Reveal>
      ) : (
        <Reveal direction="up" delay={0.05}>
          {/* Desktop: full dense table */}
          <div className="surface hidden overflow-hidden rounded-2xl md:block">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Branch</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.username}>
                      <TableCell className="font-medium">{u.email}</TableCell>
                      <TableCell>{u.name || "—"}</TableCell>
                      <TableCell className="text-sm">{u.phone_number || "—"}</TableCell>
                      <TableCell>
                        <RoleBadge role={u.role} />
                      </TableCell>
                      <TableCell>{branchName(u.branch_id) || "—"}</TableCell>
                      <TableCell>
                        <StatusBadge status={u.status} enabled={u.enabled} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          disabled={remove.isPending}
                          onClick={() => {
                            if (confirm(`Remove ${u.email}? They will lose access and stop receiving notifications.`)) {
                              remove.mutate(u.username);
                            }
                          }}
                        >
                          {remove.isPending ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="size-3.5" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Mobile: stacked card list */}
          <div className="grid gap-3 md:hidden">
            {users.map((u) => (
              <div key={u.username} className="surface card-lift rounded-2xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Mail className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{u.email}</p>
                      {u.name && (
                        <p className="truncate text-xs text-muted-foreground">{u.name}</p>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="-mr-1.5 shrink-0 text-destructive hover:text-destructive"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (confirm(`Remove ${u.email}? They will lose access and stop receiving notifications.`)) {
                        remove.mutate(u.username);
                      }
                    }}
                  >
                    {remove.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                  </Button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <RoleBadge role={u.role} />
                  <StatusBadge status={u.status} enabled={u.enabled} />
                </div>
                <div className="mt-3 grid gap-1.5 border-t border-border/50 pt-3 text-xs text-muted-foreground">
                  {u.phone_number && (
                    <span className="flex items-center gap-1.5">
                      <Phone className="size-3.5 opacity-70" />
                      {u.phone_number}
                    </span>
                  )}
                  {branchName(u.branch_id) && (
                    <span className="flex items-center gap-1.5">
                      <Building2 className="size-3.5 opacity-70" />
                      {branchName(u.branch_id)}
                    </span>
                  )}
                  {u.created_at && (
                    <span>Invited {new Date(u.created_at).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      )}
    </div>
  );
}

function RoleBadge({ role }: { role: AdminUser["role"] }) {
  const isAdmin = role === "admin";
  return (
    <Badge
      variant="outline"
      className={
        isAdmin
          ? "gap-1 border-primary/30 bg-primary/10 capitalize text-primary"
          : "gap-1 border-sky-500/40 bg-sky-500/10 capitalize text-sky-700 dark:text-sky-300"
      }
    >
      {isAdmin ? <ShieldCheck className="size-3" /> : <Building2 className="size-3" />}
      {role}
    </Badge>
  );
}

function StatusBadge({ status, enabled }: { status: string; enabled: boolean }) {
  const label = status.replace("_", " ").toLowerCase();
  return (
    <Badge
      variant="outline"
      className={
        enabled
          ? "border-emerald-500/40 bg-emerald-500/10 capitalize text-emerald-700 dark:text-emerald-400"
          : "border-rose-500/40 bg-rose-500/10 capitalize text-rose-700 dark:text-rose-400"
      }
    >
      {label}
    </Badge>
  );
}
