import test from "node:test";
import assert from "node:assert/strict";

import {
    haversineDistance,
    isValidCoordinates,
    toRadians,
} from "./haversine.js";

// Helper for comparing floating-point numbers
function assertApproximatelyEqual(
    actual: number,
    expected: number,
    tolerance = 0.001
): void {
    assert.ok(
        Math.abs(actual - expected) <= tolerance,
        `Expected ${expected}, received ${actual}`
    );
}

// DEGREES TO RADIANS

test("converts zero degrees to radians", () => {
    assert.equal(toRadians(0), 0);
});

test("converts 180 degrees to radians", () => {
    assertApproximatelyEqual(toRadians(180), Math.PI);
});

test("converts negative degrees to radians", () => {
    assertApproximatelyEqual(toRadians(-90), -Math.PI / 2);
});

// COORDINATE VALIDATION

test("accepts valid coordinates", () => {
    assert.equal(
        isValidCoordinates({
            latitude: 34.033,
            longitude: -5
        }),
        true
    );
});

test("accepts coordinate boundary values", () => {
    assert.equal(
        isValidCoordinates({
            latitude: 90,
            longitude: 180
        }),
        true
    );

    assert.equal(
        isValidCoordinates({
            latitude: -90,
            longitude: -180
        }),
        true
    );
});

test("rejects invalid latitude", () => {
    assert.equal(
        isValidCoordinates({
            latitude: 91,
            longitude: 0
        }),
        false
    );
});

test("rejects invalid longitude", () => {
    assert.equal(
        isValidCoordinates({
            latitude: 0,
            longitude: -181
        }),
        false
    );
});

test("rejects NaN coordinates", () => {
    assert.equal(
        isValidCoordinates({
            latitude: NaN,
            longitude: 0
        }),
        false
    );
});

test("rejects infinite coordinates", () => {
    assert.equal(
        isValidCoordinates({
            latitude: 0,
            longitude: Infinity
        }),
        false
    );
});

// HAVERSINE DISTANCE

test("returns zero for identical coordinates", () => {
    const origin = {
        latitude: 34.033,
        longitude: -5
    };

    const distance = haversineDistance(origin, origin);

    assert.equal(distance, 0);
});

test("calculates one degree of longitude at the equator", () => {
    const distance = haversineDistance(
        { latitude: 0, longitude: 0 },
        { latitude: 0, longitude: 1 }
    );

    assertApproximatelyEqual(distance, 111.195);
});

test("calculates one degree of latitude", () => {
    const distance = haversineDistance(
        { latitude: 0, longitude: 0 },
        { latitude: 1, longitude: 0 }
    );

    assertApproximatelyEqual(distance, 111.195);
});

test("calculates short geographic distances", () => {
    const distance = haversineDistance(
        { latitude: 34.033, longitude: -5 },
        { latitude: 34.043, longitude: -5 }
    );

    assertApproximatelyEqual(distance, 1.112);
});

test("distance is symmetric", () => {
    const a = {
        latitude: 34.033,
        longitude: -5
    };

    const b = {
        latitude: 33.573,
        longitude: -7.589
    };

    const ab = haversineDistance(a, b);
    const ba = haversineDistance(b, a);

    assertApproximatelyEqual(ab, ba);
});

test("handles antipodal coordinates", () => {
    const distance = haversineDistance(
        { latitude: 0, longitude: 0 },
        { latitude: 0, longitude: 180 }
    );

    assertApproximatelyEqual(distance, 20015.087);
});

test("handles floating-point rounding near antipodal points", () => {
    const distance = haversineDistance(
        { latitude: 10, longitude: 20 },
        { latitude: -10, longitude: -160 }
    );

    assertApproximatelyEqual(distance, 20015.087);
});

test("handles crossing the international date line", () => {
    const distance = haversineDistance(
        { latitude: 0, longitude: 179 },
        { latitude: 0, longitude: -179 }
    );

    assertApproximatelyEqual(distance, 222.390);
});

test("throws RangeError for invalid origin", () => {
    assert.throws(
        () => haversineDistance(
            { latitude: 91, longitude: 0 },
            { latitude: 0, longitude: 0 }
        ),
        RangeError
    );
});

test("throws RangeError for invalid destination", () => {
    assert.throws(
        () => haversineDistance(
            { latitude: 0, longitude: 0 },
            { latitude: 0, longitude: 181 }
        ),
        RangeError
    );
});
