import test from "node:test";
import assert from "node:assert/strict";

import type {
  BloodGroup,
} from "../generated/prisma/enums.js";

import {
  isBloodCompatible,
  getCompatibleDonorGroups,
  getCompatibleRecipientGroups,
} from "./blood-compatibility.js";

const bloodGroups: BloodGroup[] = [
  "O_NEGATIVE",
  "O_POSITIVE",
  "A_NEGATIVE",
  "A_POSITIVE",
  "B_NEGATIVE",
  "B_POSITIVE",
  "AB_NEGATIVE",
  "AB_POSITIVE",
];

// Rows represent donors.
// Columns represent recipients.
const compatibilityMatrix = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [0, 1, 0, 1, 0, 1, 0, 1],
  [0, 0, 1, 1, 0, 0, 1, 1],
  [0, 0, 0, 1, 0, 0, 0, 1],
  [0, 0, 0, 0, 1, 1, 1, 1],
  [0, 0, 0, 0, 0, 1, 0, 1],
  [0, 0, 0, 0, 0, 0, 1, 1],
  [0, 0, 0, 0, 0, 0, 0, 1],
];

for (const [donorIndex, donor] of bloodGroups.entries()) {
  for (const [recipientIndex, recipient] of bloodGroups.entries()) {
    const expected =
      compatibilityMatrix[donorIndex]![recipientIndex] === 1;

    test(`${donor} -> ${recipient}: ${expected}`, () => {
      assert.equal(
        isBloodCompatible(donor, recipient),
        expected
      );
    });
  }
}

for (const [recipientIndex, recipient] of bloodGroups.entries()) {
  test(`returns compatible donors for ${recipient}`, () => {
    const expected = bloodGroups.filter(
      (_, donorIndex) =>
        compatibilityMatrix[donorIndex]![recipientIndex] === 1
    );

    assert.deepEqual(
      new Set(getCompatibleDonorGroups(recipient)),
      new Set(expected)
    );
  });
}

for (const [donorIndex, donor] of bloodGroups.entries()) {
  test(`returns compatible recipients for ${donor}`, () => {
    const expected = bloodGroups.filter(
      (_, recipientIndex) =>
        compatibilityMatrix[donorIndex]![recipientIndex] === 1
    );

    assert.deepEqual(
      new Set(getCompatibleRecipientGroups(donor)),
      new Set(expected)
    );
  });
}

test("modifying returned donor groups does not affect compatibility", () => {
  const groups = getCompatibleDonorGroups("A_POSITIVE");
  groups.length = 0;
  assert.equal(
    isBloodCompatible("O_NEGATIVE", "A_POSITIVE"),
    true
  );
  assert.equal(
    getCompatibleDonorGroups("A_POSITIVE").length,
    4
  );
});

test("modifying returned recipient groups does not affect compatibility", () => {
  const groups =
    getCompatibleRecipientGroups("O_NEGATIVE");
  groups.length = 0;
  assert.equal(
    getCompatibleRecipientGroups("O_NEGATIVE").length,
    8
  );
});