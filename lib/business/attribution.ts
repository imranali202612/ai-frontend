import type { BusinessCampaign } from "./types";

export interface CampaignAttribution {
  campaignId: string;
  audienceSize: number;
  messagesDelivered: number;
  uniqueOpens: number;
  couponOrders: number;
  windowOrders: number;
  attributedOrders: number;
  averageOrderValue: number;
  attributedRevenue: number;
  conversionRate: number;
  windowHours: number;
  source: "preview" | "live";
}

const PREVIEW_AOV_BANDS = [18, 22, 26, 31, 38, 45];
const COUPON_RATE_BAND = [0.06, 0.09, 0.12, 0.16];
const WINDOW_RATE_BAND = [0.03, 0.05, 0.07, 0.09];
const OPEN_RATE_BAND = [0.18, 0.22, 0.26, 0.32];
const WINDOW_HOURS_BAND = [4, 6, 8, 12, 24];

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = (hash * 16777619) >>> 0;
  }
  return hash >>> 0;
}

function pick<T>(seed: number, slot: number, list: T[]): T {
  const index = (seed >>> (slot * 4)) % list.length;
  return list[index];
}

export function buildPreviewAttribution(campaign: BusinessCampaign): CampaignAttribution {
  if (campaign.audienceSize === 0 || campaign.status === "no_offer") {
    return {
      campaignId: campaign.id,
      audienceSize: campaign.audienceSize,
      messagesDelivered: 0,
      uniqueOpens: 0,
      couponOrders: 0,
      windowOrders: 0,
      attributedOrders: 0,
      averageOrderValue: 0,
      attributedRevenue: 0,
      conversionRate: 0,
      windowHours: 0,
      source: "preview",
    };
  }

  const seed = hashSeed(campaign.id);
  const audience = Math.max(campaign.audienceSize, 12);
  const openRate = pick(seed, 1, OPEN_RATE_BAND);
  const couponRate = pick(seed, 2, COUPON_RATE_BAND);
  const windowRate = pick(seed, 3, WINDOW_RATE_BAND);
  const aov = pick(seed, 4, PREVIEW_AOV_BANDS);
  const windowHours = pick(seed, 5, WINDOW_HOURS_BAND);

  const messagesDelivered = Math.max(audience - Math.round(audience * 0.04), 1);
  const uniqueOpens = Math.round(messagesDelivered * openRate);
  const couponOrders = Math.round(messagesDelivered * couponRate);
  const windowOrders = Math.round(messagesDelivered * windowRate);
  const attributedOrders = couponOrders + windowOrders;
  const attributedRevenue = attributedOrders * aov;
  const conversionRate = messagesDelivered === 0 ? 0 : attributedOrders / messagesDelivered;

  return {
    campaignId: campaign.id,
    audienceSize: audience,
    messagesDelivered,
    uniqueOpens,
    couponOrders,
    windowOrders,
    attributedOrders,
    averageOrderValue: aov,
    attributedRevenue,
    conversionRate,
    windowHours,
    source: "preview",
  };
}

export interface RestaurantAttributionSummary {
  branchId: number;
  branchName: string;
  branchTimezone: string;
  campaignCount: number;
  customersReached: number;
  attributedOrders: number;
  attributedRevenue: number;
  conversionRate: number;
  topCampaign?: { id: string; title: string; orders: number; revenue: number };
}

export function summarizeByRestaurant(campaigns: BusinessCampaign[]): RestaurantAttributionSummary[] {
  const byBranch = new Map<number, RestaurantAttributionSummary>();
  for (const campaign of campaigns) {
    const a = buildPreviewAttribution(campaign);
    const existing =
      byBranch.get(campaign.branchId) ||
      {
        branchId: campaign.branchId,
        branchName: campaign.branchName,
        branchTimezone: campaign.branchTimezone,
        campaignCount: 0,
        customersReached: 0,
        attributedOrders: 0,
        attributedRevenue: 0,
        conversionRate: 0,
        topCampaign: undefined,
      };

    existing.campaignCount += 1;
    existing.customersReached += a.messagesDelivered;
    existing.attributedOrders += a.attributedOrders;
    existing.attributedRevenue += a.attributedRevenue;
    if (!existing.topCampaign || a.attributedRevenue > existing.topCampaign.revenue) {
      existing.topCampaign = {
        id: campaign.id,
        title: campaign.title,
        orders: a.attributedOrders,
        revenue: a.attributedRevenue,
      };
    }
    byBranch.set(campaign.branchId, existing);
  }
  return Array.from(byBranch.values()).map((b) => ({
    ...b,
    conversionRate: b.customersReached === 0 ? 0 : b.attributedOrders / b.customersReached,
  }));
}
