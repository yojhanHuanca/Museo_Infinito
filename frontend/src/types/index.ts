export type Era = "PALEOLITICO_INFERIOR" | "PALEOLITICO_MEDIO" | "PALEOLITICO_SUPERIOR" | "NEOLITICO" | "PRECERAMICO_ANDINO";
export type SceneId = "savanna" | "fire" | "shelter" | "cave" | "ice" | "andes" | "village" | "megalith" | "caral";
export type User = { id: string; name: string; email: string; role: "VISITOR" | "ADMIN" };
export type GalleryRef = { name: string; slug: string; era: Era; scene: string };

export type Gallery = {
  id: string; name: string; slug: string; era: Era; order: number; periodLabel: string; yearsAgo: number;
  summary: string; description: string; image: string; scene: SceneId; narration: string; color: string; published: boolean;
  _count?: { exhibits: number; hotspots?: number };
};

export type Conservation = "EXCELLENT" | "GOOD" | "FAIR" | "FRAGILE" | "RESTORATION";
export type StorageStatus = "ON_DISPLAY" | "STORAGE" | "ON_LOAN";

export type Exhibit = {
  id: string; title: string; slug: string; category: string; culture: string; period: string; yearsAgo: number; location: string;
  summary: string; story: string; image: string; images?: string[]; imageCaptions?: string[]; modelType: string; modelUrl?: string | null;
  source?: string | null; sourceUrl?: string | null; accessionNumber?: string | null; material?: string; dimensions?: string;
  conservation?: Conservation; storage?: StorageStatus; published?: boolean; galleryId?: string; gallery?: GalleryRef;
  _count?: { reviews: number; favorites: number };
};

export type HotspotKind = "EXHIBIT" | "INFO" | "LINK";
export type Hotspot = {
  id: string; galleryId: string; kind: HotspotKind; yaw: number; pitch: number; title: string; body: string;
  exhibitId: string | null; targetGalleryId: string | null;
  exhibit?: { slug: string; title: string; image: string; period: string; summary: string; modelType: string } | null;
  targetGallery?: { slug: string; name: string } | null;
};
export type GalleryDetail = Gallery & { exhibits: Exhibit[]; hotspots: Hotspot[] };
export type GalleryNeighbour = { slug: string; name: string; scene: string } | null;

export type EventKind = "EXHIBITION" | "WORKSHOP" | "TALK" | "NIGHT" | "FAMILY";
export type MuseumEvent = {
  id: string; title: string; slug: string; kind: EventKind; summary: string; description: string; image: string; scene: SceneId;
  location: string; host: string; startsAt: string; endsAt: string; capacity: number; priceCents: number; concessionCents: number;
  published: boolean; remaining?: number; sold?: number; revenueCents?: number; checkedIn?: number;
};

export type TicketType = "GENERAL" | "STUDENT" | "CHILD" | "SENIOR";
export type PaymentMethod = "CARD" | "YAPE" | "PLIN" | "PAGOEFECTIVO";
export type OrderStatus = "PENDING" | "AWAITING_3DS" | "AWAITING_PAYMENT" | "PAID" | "FAILED" | "EXPIRED" | "REFUNDED";
export type TicketsConfig = {
  prices: Record<TicketType, { label: string; cents: number; note: string }>; slots: string[]; slotCapacity: number;
  maxPerOrder: number; bookingWindowDays: number; refundWindowHours: number; today: string; closedWeekday: number;
};
export type SlotAvailability = { slot: string; capacity: number; remaining: number; past: boolean };
export type Ticket = { id: string; code: string; type: TicketType; priceCents: number; visitDate: string; slot: string; status: "VALID" | "USED" | "REFUNDED"; usedAt: string | null };
export type Order = {
  id: string; code: string; kind: "ADMISSION" | "EVENT"; status: OrderStatus; visitDate: string; slot: string;
  subtotalCents: number; discountCents: number; totalCents: number; currency: string; method: PaymentMethod | null;
  cardBrand: string | null; cardLast4: string | null; walletPhone: string | null; cip: string | null; failureReason: string | null;
  buyerName: string; buyerEmail: string; buyerDocType: string; buyerDoc: string; buyerPhone: string; authCode: string | null;
  expiresAt: string; paidAt: string | null; refundedAt: string | null; createdAt: string;
  items: { id: string; type: TicketType; quantity: number; unitCents: number }[];
  tickets: Ticket[];
  event: { id: string; title: string; slug: string; location: string; image: string; scene: SceneId; startsAt: string; endsAt: string } | null;
  coupon: { code: string } | null;
};
export type Quote = {
  lines: { type: TicketType; quantity: number; unitCents: number }[]; subtotalCents: number; discountCents: number; totalCents: number;
  visitDate: string; slot: string; capacity: number; remaining: number; event: { id: string; title: string } | null; coupon: { code: string; description: string } | null;
};

export type ReviewStatus = "PENDING" | "PUBLISHED" | "HIDDEN";
export type Review = {
  id: string; rating: number; comment: string; status: ReviewStatus; createdAt: string; updatedAt: string;
  user: { name: string; email?: string }; exhibit: { title: string; slug: string; culture?: string };
};

export type AdminOverview = {
  kpis: {
    revenueTodayCents: number; revenueMonthCents: number; ticketsMonth: number; ticketsToday: number; usedToday: number; occupancyTodayPercent: number;
    approvalRate: number; tourVisits30: number; pendingReviews: number; averageRating: number; visitors: number; loansDue: number; pendingCip: number; refundedCents: number;
  };
  daily: { key: string; label: string; revenueCents: number; tickets: number }[];
  byMethod: Record<PaymentMethod, number>;
  byType: Record<TicketType, number>;
  heat: { gallery: string; slug: string; days: number[]; total: number }[];
  upcomingEvents: { id: string; title: string; slug: string; kind: EventKind; startsAt: string; capacity: number; sold: number }[];
};
export type AdminOrder = Omit<Order, "tickets"> & {
  attempts: { id: string; method: PaymentMethod; approved: boolean; reason: string; createdAt: string }[];
  _count: { tickets: number };
  event: { title: string; slug: string } | null;
};
export type Coupon = { id: string; code: string; description: string; percentOff: number | null; amountOffCents: number | null; maxUses: number | null; uses: number; validUntil: string | null; active: boolean; discountGivenCents?: number };
export type Loan = {
  id: string; exhibitId: string; direction: "OUTGOING" | "INCOMING"; institution: string; contact: string; startDate: string; dueDate: string;
  returnedAt: string | null; insuranceCents: number; notes: string; exhibit: { title: string; slug: string; accessionNumber: string | null; image: string };
};
