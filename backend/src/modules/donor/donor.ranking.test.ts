import test from "node:test";
import assert from "node:assert/strict";

import { TopK } from "../../algorithms/top-k.js";

import {
  compareDonors,
  rankDonor,
  type RankedDonor,
} from "./donor.ranking.js";

test("exact matches rank before compatible matches", () => {
  const exact = rankDonor(
    {
      id: "donor-2",
      bloodGroup: "A_POSITIVE",
      city: "Fes",
    },
    "A_POSITIVE"
  );

  const compatible = rankDonor(
    {
      id: "donor-1",
      bloodGroup: "O_NEGATIVE",
      city: "Fes",
    },
    "A_POSITIVE"
  );

  assert.equal(exact.matchType, "EXACT");

  assert.equal(
    compatible.matchType,
    "COMPATIBLE"
  );

  assert.ok(
    compareDonors(exact, compatible) < 0
  );
});

test("equal matches use deterministic ID ordering", () => {
  const a = rankDonor(
    {
      id: "donor-a",
      bloodGroup: "A_POSITIVE",
      city: "Fes",
    },
    "A_POSITIVE"
  );

  const b = rankDonor(
    {
      id: "donor-b",
      bloodGroup: "A_POSITIVE",
      city: "Fes",
    },
    "A_POSITIVE"
  );

  assert.ok(compareDonors(a, b) < 0);

  assert.ok(compareDonors(b, a) > 0);

  assert.equal(compareDonors(a, a), 0);
});

test("TopK retains the best ranked donors", () => {
  const candidates: RankedDonor[] = [
    {
      id: "d",
      bloodGroup: "O_NEGATIVE",
      city: "Fes",
      matchType: "COMPATIBLE",
    },
    {
      id: "c",
      bloodGroup: "A_POSITIVE",
      city: "Fes",
      matchType: "EXACT",
    },
    {
      id: "b",
      bloodGroup: "A_NEGATIVE",
      city: "Fes",
      matchType: "COMPATIBLE",
    },
    {
      id: "a",
      bloodGroup: "A_POSITIVE",
      city: "Fes",
      matchType: "EXACT",
    },
  ];

  const top = new TopK<RankedDonor>(
    2,
    compareDonors
  );

  top.addMany(candidates);

  assert.deepEqual(
    top.results().map((donor) => donor.id),
    ["a", "c"]
  );
});
