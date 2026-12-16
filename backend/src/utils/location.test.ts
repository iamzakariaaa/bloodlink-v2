import test from "node:test";
import assert from "node:assert/strict";

import {
  approximateCoordinates,
  getDistanceBand,
} from "./location.js";

// COORDINATE APPROXIMATION

test("rounds coordinates to two decimal places", () => {
  const result = approximateCoordinates({
    latitude: 34.0331,
    longitude: -5.0003,
  });

  assert.deepEqual(result, {
    latitude: 34.03,
    longitude: -5,
  });
});

test("rounds positive and negative coordinates correctly", () => {
  const result = approximateCoordinates({
    latitude: 34.0378,
    longitude: -5.0678,
  });

  assert.deepEqual(result, {
    latitude: 34.04,
    longitude: -5.07,
  });
});

test("preserves valid boundary coordinates", () => {
  assert.deepEqual(
    approximateCoordinates({
      latitude: 90,
      longitude: 180,
    }),
    {
      latitude: 90,
      longitude: 180,
    }
  );

  assert.deepEqual(
    approximateCoordinates({
      latitude: -90,
      longitude: -180,
    }),
    {
      latitude: -90,
      longitude: -180,
    }
  );
});

test("does not mutate the original coordinates", () => {
  const original = {
    latitude: 34.0378,
    longitude: -5.0678,
  };

  const snapshot = { ...original };

  const result = approximateCoordinates(original);

  assert.deepEqual(original, snapshot);
  assert.notEqual(result, original);
});

test("rejects invalid latitude", () => {
  assert.throws(
    () =>
      approximateCoordinates({
        latitude: 91,
        longitude: 0,
      }),
    RangeError
  );
});

test("rejects invalid longitude", () => {
  assert.throws(
    () =>
      approximateCoordinates({
        latitude: 0,
        longitude: -181,
      }),
    RangeError
  );
});

test("rejects NaN coordinates", () => {
  assert.throws(
    () =>
      approximateCoordinates({
        latitude: NaN,
        longitude: 0,
      }),
    RangeError
  );
});

test("rejects infinite coordinates", () => {
  assert.throws(
    () =>
      approximateCoordinates({
        latitude: 0,
        longitude: Infinity,
      }),
    RangeError
  );
});

// DISTANCE BANDS

const distanceCases = [
  { distance: 0, expected: "UNDER_2_KM" },
  { distance: 1999, expected: "UNDER_2_KM" },
  { distance: 2000, expected: "2_TO_5_KM" },
  { distance: 4999, expected: "2_TO_5_KM" },
  { distance: 5000, expected: "5_TO_10_KM" },
  { distance: 9999, expected: "5_TO_10_KM" },
  { distance: 10000, expected: "10_TO_20_KM" },
  { distance: 19999, expected: "10_TO_20_KM" },
  { distance: 20000, expected: "20_TO_50_KM" },
  { distance: 49999, expected: "20_TO_50_KM" },
  { distance: 50000, expected: "50_PLUS_KM" },
  { distance: 100000, expected: "50_PLUS_KM" },
];

for (const { distance, expected } of distanceCases) {
  test(`classifies ${distance} meters as ${expected}`, () => {
    assert.equal(
      getDistanceBand(distance),
      expected
    );
  });
}

for (const distance of [-1, NaN, Infinity, -Infinity]) {
  test(`rejects invalid distance: ${distance}`, () => {
    assert.throws(
      () => getDistanceBand(distance),
      RangeError
    );
  });
}