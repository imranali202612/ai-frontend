"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PlusCircle,
  Search,
  Store,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  BranchPreviewSchema,
  type BranchPreview,
} from "@/lib/api/schemas";
import { formatNumber } from "@/lib/utils/format";

const lookupSchema = z.object({
  branch_id: z
    .string()
    .min(1, "Enter a branch id")
    .regex(/^\d+$/, "Numeric ids only"),
  display_name: z.string().optional(),
});

type LookupValues = z.infer<typeof lookupSchema>;

async function fetchPreview(branchId: number): Promise<BranchPreview> {
  const res = await fetch(`/api/admin/branches-proxy/preview/${branchId}`);
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      (body && (body.detail || body.error)) ||
        `Branch lookup failed (${res.status})`,
    );
  }
  return BranchPreviewSchema.parse(body);
}

async function commitAdd(payload: { branch_id: number; display_name?: string }) {
  const res = await fetch("/api/admin/branches-proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      (body && (body.detail || body.error)) || `Add failed (${res.status})`,
    );
  }
  return body as {
    branch_id: number;
    added: boolean;
    name?: string;
    warning?: string;
    reason?: string;
  };
}

export function AddRestaurantDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<BranchPreview | null>(null);

  const form = useForm<LookupValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: { branch_id: "", display_name: "" },
  });

  const lookup = useMutation({
    mutationFn: (values: LookupValues) => fetchPreview(Number(values.branch_id)),
    onSuccess: (data) => {
      setPreview(data);
      if (!form.getValues("display_name")) {
        form.setValue("display_name", data.name);
      }
    },
    onError: (err) => {
      setPreview(null);
      toast.error("Lookup failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    },
  });

  const add = useMutation({
    mutationFn: commitAdd,
    onSuccess: (resp) => {
      qc.invalidateQueries({ queryKey: ["admin-branches"] });
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
      if (resp.added) {
        toast.success(`Added ${resp.name || `branch #${resp.branch_id}`}`, {
          description: resp.warning,
        });
      } else {
        toast.info("Already in scope", {
          description: `Branch #${resp.branch_id} was already part of MIA's pilot.`,
        });
      }
      reset();
    },
    onError: (err) => {
      toast.error("Add failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    },
  });

  function reset() {
    setOpen(false);
    setPreview(null);
    form.reset({ branch_id: "", display_name: "" });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        else setOpen(true);
      }}
    >
      <Button onClick={() => setOpen(true)} className="shine">
        <PlusCircle className="mr-1.5 size-4" />
        Add restaurant
      </Button>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add a restaurant to MIA</DialogTitle>
          <DialogDescription>
            Enter a branch id from <span className="font-mono">restaurant_db</span>.
            We&apos;ll preview the live data first, then enable MIA for that branch.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((v) => {
              if (!preview) lookup.mutate(v);
              else
                add.mutate({
                  branch_id: Number(v.branch_id),
                  display_name: v.display_name?.trim() || undefined,
                });
            })}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="branch_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Branch ID</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input
                        placeholder="e.g. 712"
                        inputMode="numeric"
                        autoComplete="off"
                        disabled={!!preview}
                        {...field}
                      />
                    </FormControl>
                    {!preview && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => form.handleSubmit((v) => lookup.mutate(v))()}
                        disabled={lookup.isPending}
                      >
                        {lookup.isPending ? (
                          <Loader2 className="mr-1 size-4 animate-spin" />
                        ) : (
                          <Search className="mr-1 size-4" />
                        )}
                        Look up
                      </Button>
                    )}
                  </div>
                  <FormDescription>
                    Looked up against <span className="font-mono">restaurant_db</span>{" "}
                    in read-only mode. Nothing is written until you confirm.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {preview && (
              <div className="space-y-3">
                <PreviewCard preview={preview} />

                {preview.already_in_scope && (
                  <Alert>
                    <CheckCircle2 className="size-4" />
                    <AlertTitle>Already in scope</AlertTitle>
                    <AlertDescription>
                      This branch is already enabled for MIA. Re-submitting will be a no-op.
                    </AlertDescription>
                  </Alert>
                )}

                {!preview.enabled && (
                  <Alert variant="destructive">
                    <AlertTriangle className="size-4" />
                    <AlertTitle>Branch is disabled in restaurant_db</AlertTitle>
                    <AlertDescription>
                      You can still enable MIA for it, but the trigger
                      detector will skip it during autonomous scans.
                    </AlertDescription>
                  </Alert>
                )}

                <FormField
                  control={form.control}
                  name="display_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Display name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder={preview.name} />
                      </FormControl>
                      <FormDescription>
                        Shown across the admin and operator UI. Defaults to the
                        restaurant&apos;s name in the POS database.
                      </FormDescription>
                    </FormItem>
                  )}
                />
              </div>
            )}

            <DialogFooter>
              {preview ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setPreview(null);
                      form.setValue("display_name", "");
                    }}
                  >
                    Look up another
                  </Button>
                  <Button type="submit" disabled={add.isPending} className="shine">
                    {add.isPending && <Loader2 className="mr-1 size-4 animate-spin" />}
                    {preview.already_in_scope ? "Re-confirm" : "Add to MIA pilot"}
                  </Button>
                </>
              ) : (
                <Button type="button" variant="ghost" onClick={reset}>
                  Cancel
                </Button>
              )}
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function PreviewCard({ preview }: { preview: BranchPreview }) {
  return (
    <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/[0.06] via-muted/30 to-muted/30 p-4">
      <div className="flex items-center gap-2.5">
        <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-md shadow-primary/25">
          <Store className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="line-clamp-1 font-semibold">{preview.name}</p>
          <p className="text-xs text-muted-foreground">
            #{preview.branch_id} · {preview.timezone || "Unknown TZ"}
          </p>
        </div>
        <div className="ml-auto flex gap-1.5">
          {preview.enabled ? (
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
              Active in POS
            </Badge>
          ) : (
            <Badge variant="destructive">Disabled in POS</Badge>
          )}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Customers" value={formatNumber(preview.customer_count)} />
        <Stat label="Orders 24h" value={formatNumber(preview.orders_24h)} />
        <Stat label="Orders 7d" value={formatNumber(preview.orders_7d)} />
        <Stat label="Menu items" value={formatNumber(preview.menu_item_count)} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/60 p-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
