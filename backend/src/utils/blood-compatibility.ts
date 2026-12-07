import type {
  BloodGroup,
} from "../generated/prisma/enums.js";

const compatibilityMap: ReadonlyMap<
  BloodGroup,
  ReadonlySet<BloodGroup>
> = new Map<BloodGroup, ReadonlySet<BloodGroup>>([
  [
    "O_NEGATIVE",
    new Set([
      "O_NEGATIVE",
    ]),
  ],
  [
    "O_POSITIVE",
    new Set([
      "O_NEGATIVE",
      "O_POSITIVE",
    ]),
  ],
  [
    "A_NEGATIVE",
    new Set([
      "O_NEGATIVE",
      "A_NEGATIVE",
    ]),
  ],
  [
    "A_POSITIVE",
    new Set([
      "O_NEGATIVE",
      "O_POSITIVE",
      "A_NEGATIVE",
      "A_POSITIVE",
    ]),
  ],
  [
    "B_NEGATIVE",
    new Set([
      "O_NEGATIVE",
      "B_NEGATIVE",
    ]),
  ],
  [
    "B_POSITIVE",
    new Set([
      "O_NEGATIVE",
      "O_POSITIVE",
      "B_NEGATIVE",
      "B_POSITIVE",
    ]),
  ],
  [
    "AB_NEGATIVE",
    new Set([
      "O_NEGATIVE",
      "A_NEGATIVE",
      "B_NEGATIVE",
      "AB_NEGATIVE",
    ]),
  ],
  [
    "AB_POSITIVE",
    new Set([
      "O_NEGATIVE",
      "O_POSITIVE",
      "A_NEGATIVE",
      "A_POSITIVE",
      "B_NEGATIVE",
      "B_POSITIVE",
      "AB_NEGATIVE",
      "AB_POSITIVE",
    ]),
  ],
]);

export function isBloodCompatible(
  donor: BloodGroup,
  recipient: BloodGroup
): boolean {
  return (
    compatibilityMap.get(recipient)?.has(donor)
    ?? false
  );
}

export function getCompatibleDonorGroups(
  recipient: BloodGroup
): BloodGroup[] {
  return Array.from(
    compatibilityMap.get(recipient) ?? []
  );
}

export function getCompatibleRecipientGroups(
  donor: BloodGroup
): BloodGroup[] {
  return Array.from(
    compatibilityMap.entries()
  )
    .filter(([, donors]) => donors.has(donor))
    .map(([recipient]) => recipient);
}
