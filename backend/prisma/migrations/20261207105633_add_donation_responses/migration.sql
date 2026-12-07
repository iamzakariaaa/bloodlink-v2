-- CreateEnum
CREATE TYPE "DonationResponseStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'WITHDRAWN');

-- CreateTable
CREATE TABLE "donation_responses" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "donorId" UUID NOT NULL,
    "status" "DonationResponseStatus" NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donation_responses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "donation_responses_requestId_status_idx" ON "donation_responses"("requestId", "status");

-- CreateIndex
CREATE INDEX "donation_responses_donorId_createdAt_idx" ON "donation_responses"("donorId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "donation_responses_requestId_donorId_key" ON "donation_responses"("requestId", "donorId");

-- AddForeignKey
ALTER TABLE "donation_responses" ADD CONSTRAINT "donation_responses_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "blood_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation_responses" ADD CONSTRAINT "donation_responses_donorId_fkey" FOREIGN KEY ("donorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
