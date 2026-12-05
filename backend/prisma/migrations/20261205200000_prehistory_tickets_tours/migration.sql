-- CreateEnum
CREATE TYPE "Era" AS ENUM ('PALEOLITICO_INFERIOR', 'PALEOLITICO_MEDIO', 'PALEOLITICO_SUPERIOR', 'NEOLITICO', 'PRECERAMICO_ANDINO');

-- CreateEnum
CREATE TYPE "Conservation" AS ENUM ('EXCELLENT', 'GOOD', 'FAIR', 'FRAGILE', 'RESTORATION');

-- CreateEnum
CREATE TYPE "StorageStatus" AS ENUM ('ON_DISPLAY', 'STORAGE', 'ON_LOAN');

-- CreateEnum
CREATE TYPE "HotspotKind" AS ENUM ('EXHIBIT', 'INFO', 'LINK');

-- CreateEnum
CREATE TYPE "EventKind" AS ENUM ('EXHIBITION', 'WORKSHOP', 'TALK', 'NIGHT', 'FAMILY');

-- CreateEnum
CREATE TYPE "OrderKind" AS ENUM ('ADMISSION', 'EVENT');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'AWAITING_3DS', 'AWAITING_PAYMENT', 'PAID', 'FAILED', 'EXPIRED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "TicketType" AS ENUM ('GENERAL', 'STUDENT', 'CHILD', 'SENIOR');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('VALID', 'USED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "LoanDirection" AS ENUM ('OUTGOING', 'INCOMING');



-- DropForeignKey
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_subscriptionId_fkey";

-- DropForeignKey
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_userId_fkey";

-- DropForeignKey
ALTER TABLE "Subscription" DROP CONSTRAINT "Subscription_userId_fkey";

-- La colección pasa a ser prehistórica: se retira el contenido anterior.
DELETE FROM "Gallery";
DELETE FROM "CatalogTerm";

-- AlterTable
ALTER TABLE "Exhibit" ADD COLUMN     "accessionNumber" TEXT,
ADD COLUMN     "conservation" "Conservation" NOT NULL DEFAULT 'GOOD',
ADD COLUMN     "dimensions" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "material" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "storage" "StorageStatus" NOT NULL DEFAULT 'ON_DISPLAY',
ADD COLUMN     "yearsAgo" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "culture" SET DEFAULT 'Prehistoria',
ALTER COLUMN "modelType" SET DEFAULT 'biface';

-- AlterTable
ALTER TABLE "Gallery" DROP COLUMN "region",
ADD COLUMN     "era" "Era" NOT NULL,
ADD COLUMN     "narration" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "order" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "periodLabel" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "scene" TEXT NOT NULL DEFAULT 'savanna',
ADD COLUMN     "yearsAgo" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "color" SET DEFAULT '#b4622d';

-- DropTable
DROP TABLE "Payment";

-- DropTable
DROP TABLE "Subscription";

-- DropEnum
DROP TYPE "PaymentStatus";

-- RecreateEnum
DROP TYPE "PaymentMethod";
CREATE TYPE "PaymentMethod" AS ENUM ('CARD', 'YAPE', 'PLIN', 'PAGOEFECTIVO');

-- DropEnum
DROP TYPE "Region";

-- DropEnum
DROP TYPE "SubscriptionPlan";

-- DropEnum
DROP TYPE "SubscriptionStatus";

-- CreateTable
CREATE TABLE "TourHotspot" (
    "id" TEXT NOT NULL,
    "galleryId" TEXT NOT NULL,
    "kind" "HotspotKind" NOT NULL DEFAULT 'INFO',
    "yaw" DOUBLE PRECISION NOT NULL,
    "pitch" DOUBLE PRECISION NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "exhibitId" TEXT,
    "targetGalleryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TourHotspot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GalleryVisit" (
    "id" TEXT NOT NULL,
    "galleryId" TEXT NOT NULL,
    "mode" TEXT NOT NULL DEFAULT '360',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GalleryVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "kind" "EventKind" NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "image" TEXT NOT NULL DEFAULT '',
    "scene" TEXT NOT NULL DEFAULT 'fire',
    "location" TEXT NOT NULL,
    "host" TEXT NOT NULL DEFAULT '',
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "concessionCents" INTEGER NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Coupon" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "percentOff" INTEGER,
    "amountOffCents" INTEGER,
    "maxUses" INTEGER,
    "uses" INTEGER NOT NULL DEFAULT 0,
    "validUntil" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Coupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "OrderKind" NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "eventId" TEXT,
    "visitDate" TIMESTAMP(3) NOT NULL,
    "slot" TEXT NOT NULL,
    "subtotalCents" INTEGER NOT NULL,
    "discountCents" INTEGER NOT NULL DEFAULT 0,
    "totalCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'PEN',
    "couponId" TEXT,
    "method" "PaymentMethod",
    "cardBrand" TEXT,
    "cardLast4" TEXT,
    "walletPhone" TEXT,
    "cip" TEXT,
    "otpAttempts" INTEGER NOT NULL DEFAULT 0,
    "failureReason" TEXT,
    "buyerName" TEXT NOT NULL,
    "buyerEmail" TEXT NOT NULL,
    "buyerDocType" TEXT NOT NULL DEFAULT 'DNI',
    "buyerDoc" TEXT NOT NULL,
    "buyerPhone" TEXT NOT NULL DEFAULT '',
    "authCode" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "paidAt" TIMESTAMP(3),
    "refundedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "type" "TicketType" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitCents" INTEGER NOT NULL,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ticket" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "eventId" TEXT,
    "type" "TicketType" NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "visitDate" TIMESTAMP(3) NOT NULL,
    "slot" TEXT NOT NULL,
    "status" "TicketStatus" NOT NULL DEFAULT 'VALID',
    "usedAt" TIMESTAMP(3),
    "checkedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Loan" (
    "id" TEXT NOT NULL,
    "exhibitId" TEXT NOT NULL,
    "direction" "LoanDirection" NOT NULL,
    "institution" TEXT NOT NULL,
    "contact" TEXT NOT NULL DEFAULT '',
    "startDate" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "returnedAt" TIMESTAMP(3),
    "insuranceCents" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Loan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TourHotspot_galleryId_idx" ON "TourHotspot"("galleryId");

-- CreateIndex
CREATE INDEX "GalleryVisit_galleryId_createdAt_idx" ON "GalleryVisit"("galleryId", "createdAt");

-- CreateIndex
CREATE INDEX "GalleryVisit_createdAt_idx" ON "GalleryVisit"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Event_slug_key" ON "Event"("slug");

-- CreateIndex
CREATE INDEX "Event_startsAt_idx" ON "Event"("startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_code_key" ON "Coupon"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Order_code_key" ON "Order"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Order_cip_key" ON "Order"("cip");

-- CreateIndex
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Order_visitDate_slot_idx" ON "Order"("visitDate", "slot");

-- CreateIndex
CREATE UNIQUE INDEX "Ticket_code_key" ON "Ticket"("code");

-- CreateIndex
CREATE INDEX "Ticket_orderId_idx" ON "Ticket"("orderId");

-- CreateIndex
CREATE INDEX "Ticket_visitDate_slot_idx" ON "Ticket"("visitDate", "slot");

-- CreateIndex
CREATE INDEX "Loan_dueDate_idx" ON "Loan"("dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "Exhibit_accessionNumber_key" ON "Exhibit"("accessionNumber");

-- CreateIndex
CREATE INDEX "Gallery_order_idx" ON "Gallery"("order");

-- AddForeignKey
ALTER TABLE "TourHotspot" ADD CONSTRAINT "TourHotspot_galleryId_fkey" FOREIGN KEY ("galleryId") REFERENCES "Gallery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourHotspot" ADD CONSTRAINT "TourHotspot_exhibitId_fkey" FOREIGN KEY ("exhibitId") REFERENCES "Exhibit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TourHotspot" ADD CONSTRAINT "TourHotspot_targetGalleryId_fkey" FOREIGN KEY ("targetGalleryId") REFERENCES "Gallery"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryVisit" ADD CONSTRAINT "GalleryVisit_galleryId_fkey" FOREIGN KEY ("galleryId") REFERENCES "Gallery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "Coupon"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_checkedById_fkey" FOREIGN KEY ("checkedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Loan" ADD CONSTRAINT "Loan_exhibitId_fkey" FOREIGN KEY ("exhibitId") REFERENCES "Exhibit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "PaymentAttempt" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "approved" BOOLEAN NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PaymentAttempt_createdAt_idx" ON "PaymentAttempt"("createdAt");

-- CreateIndex
CREATE INDEX "PaymentAttempt_orderId_idx" ON "PaymentAttempt"("orderId");

-- AddForeignKey
ALTER TABLE "PaymentAttempt" ADD CONSTRAINT "PaymentAttempt_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

