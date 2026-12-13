-- AlterTable
ALTER TABLE "blood_requests" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION;

ALTER TABLE "blood_requests"
ADD CONSTRAINT "blood_requests_valid_coordinates"
CHECK (
    (
        "latitude" IS NULL
        AND "longitude" IS NULL
    )
    OR
    (
        "latitude" IS NOT NULL
        AND "longitude" IS NOT NULL
        AND "latitude" BETWEEN -90 AND 90
        AND "longitude" BETWEEN -180 AND 180
    )
);