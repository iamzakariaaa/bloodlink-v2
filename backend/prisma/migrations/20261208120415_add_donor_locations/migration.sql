-- Enable PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

-- CreateTable
CREATE TABLE "donor_locations" (
    "id" UUID NOT NULL,
    "donorProfileId" UUID NOT NULL,
    "location" geography(Point, 4326) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donor_locations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "donor_locations_donorProfileId_key" ON "donor_locations"("donorProfileId");

-- AddForeignKey
ALTER TABLE "donor_locations" ADD CONSTRAINT "donor_locations_donorProfileId_fkey" FOREIGN KEY ("donorProfileId") REFERENCES "donor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Create spatial index
CREATE INDEX donor_locations_location_idx
ON 	donor_locations
USING GIST (location);