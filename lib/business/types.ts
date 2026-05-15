import type { MessageSample } from "@/lib/api/schemas";

export type BusinessCampaignStatus =
  | "draft"
  | "generating"
  | "ready_for_review"
  | "approved_test"
  | "no_offer"
  | "blocked";

export interface BusinessCampaign {
  id: string;
  branchId: number;
  branchName: string;
  branchTimezone: string;
  title: string;
  offer: string;
  couponCode?: string | null;
  couponExpiresAt?: string | null;
  orderLink?: string | null;
  status: BusinessCampaignStatus;
  createdAt: string;
  audienceSize: number;
  smsCount: number;
  emailCount: number;
  operatingMode: string;
  triggerType: string;
  segmentSummary: Record<string, number>;
  preview?: MessageSample;
}

export function formatCampaignStatus(status: BusinessCampaignStatus): string {
  switch (status) {
    case "ready_for_review":
      return "Ready for review";
    case "approved_test":
      return "Approved in test";
    case "generating":
      return "Generating";
    case "no_offer":
      return "Skipped \u00b7 no eligible offer";
    case "blocked":
      return "Needs attention";
    default:
      return "Draft";
  }
}
