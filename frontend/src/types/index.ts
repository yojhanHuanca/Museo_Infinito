export type Region = "COSTA" | "ANDES" | "AMAZONIA";
export type User = { id: string; name: string; email: string; role: "VISITOR" | "ADMIN" };
export type Gallery = {
  id: string; name: string; slug: string; region: Region; summary: string; description: string;
  image: string; color: string; published: boolean; _count?: { exhibits: number };
};
export type Exhibit = {
  id: string; title: string; slug: string; category: string; period: string; location: string;
  culture: string; summary: string; story: string; image: string; images?: string[]; imageCaptions?: string[]; modelType?: string; modelUrl?: string | null; source?: string | null; sourceUrl?: string | null;
  published?: boolean; galleryId?: string; gallery?: { name: string; slug: string; region: Region };
};

export type MembershipPlanId = "SUPPORTER_MONTHLY" | "SUPPORTER_ANNUAL";
export type MembershipPlan = { name: string; amountCents: number; durationDays: number; cadence: string };
export type Subscription = {
  id: string; plan: MembershipPlanId; status: "ACTIVE" | "CANCELED"; startedAt: string; endsAt: string; cancelledAt: string | null;
};
export type Payment = {
  id: string; plan: MembershipPlanId; amountCents: number; currency: string; method: "SIMULATED_CARD" | "SIMULATED_YAPE";
  status: "APPROVED" | "DECLINED"; reference: string; createdAt: string; subscription?: { plan?: MembershipPlanId; status?: "ACTIVE" | "CANCELED" } | null;
};
export type AdminSubscription = Subscription & { user: { name: string; email: string } };
export type AdminPayment = Payment & { user: { name: string; email: string } };
export type ReviewStatus = "PENDING" | "PUBLISHED" | "HIDDEN";
export type Review = {
  id: string; rating: number; comment: string; status: ReviewStatus; createdAt: string; updatedAt: string;
  user: { name: string; email?: string }; exhibit: { title: string; slug: string; culture?: string };
};
export type AdminAnalytics = {
  kpis: { visitors: number; activeSubscriptions: number; monthlyRevenueCents: number; publishedReviews: number; pendingReviews: number; averageRating: number; conversionPercent: number };
  monthly: { key: string; month: string; revenueCents: number; newVisitors: number; newSubscriptions: number }[];
  planMix: { plan: MembershipPlanId; count: number }[];
  topExhibits: { title: string; slug: string; average: number; reviews: number }[];
};

