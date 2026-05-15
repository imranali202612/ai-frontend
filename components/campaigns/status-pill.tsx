import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatCampaignStatus, type BusinessCampaignStatus } from "@/lib/business/types";

const styles: Record<BusinessCampaignStatus, string> = {
  ready_for_review: "bg-primary/10 text-primary border-primary/20",
  approved_test: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  generating: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25",
  no_offer: "bg-muted text-muted-foreground border-border",
  blocked: "bg-destructive/10 text-destructive border-destructive/25",
  draft: "bg-muted text-muted-foreground border-border",
};

export function StatusPill({ status }: { status: BusinessCampaignStatus }) {
  return (
    <Badge variant="outline" className={cn("gap-1.5", styles[status])}>
      <span className="size-1.5 rounded-full bg-current opacity-80" />
      {formatCampaignStatus(status)}
    </Badge>
  );
}
