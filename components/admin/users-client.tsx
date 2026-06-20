"use client";

import { useState } from "react";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">{usersQuery.data?.length || 0} users in the pool.</p>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="mr-1.5 size-4" />
                Invite user
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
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
                    <Button type="submit" disabled={invite.isPending}>
                      {invite.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
                      Send invite
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
        <div className="overflow-x-auto rounded-md border border-border">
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
              {(usersQuery.data || []).map((u) => (
                <TableRow key={u.username}>
                  <TableCell className="font-medium">{u.email}</TableCell>
                  <TableCell>{u.name || "—"}</TableCell>
                  <TableCell className="text-sm">{u.phone_number || "—"}</TableCell>
                  <TableCell><Badge variant="outline" className="capitalize">{u.role}</Badge></TableCell>
                  <TableCell>{u.branch_id ? `#${u.branch_id}` : "—"}</TableCell>
                  <TableCell>
                    <Badge variant={u.enabled ? "outline" : "destructive"} className="capitalize">
                      {u.status.replace("_", " ").toLowerCase()}
                    </Badge>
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
              {(usersQuery.data || []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    No users yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
