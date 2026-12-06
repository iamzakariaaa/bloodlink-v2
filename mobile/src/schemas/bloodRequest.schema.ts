import { z } from "zod";

export function parseLocalDeadline(
  date: string,
  time: string
): Date | null {
  const result = new Date(`${date}T${time}:00`);

  if (Number.isNaN(result.getTime())) {
    return null;
  }

  const pad = (value: number) =>
    String(value).padStart(2, "0");

  const actualDate =
    `${result.getFullYear()}-` +
    `${pad(result.getMonth() + 1)}-` +
    `${pad(result.getDate())}`;

  const actualTime =
    `${pad(result.getHours())}:` +
    `${pad(result.getMinutes())}`;

  if (actualDate !== date || actualTime !== time) {
    return null;
  }

  return result;
}

export const bloodRequestFormSchema = z
  .object({
    patientName: z.string().trim().min(2).max(100),

    bloodGroup: z.enum([
      "A_POSITIVE",
      "A_NEGATIVE",
      "B_POSITIVE",
      "B_NEGATIVE",
      "AB_POSITIVE",
      "AB_NEGATIVE",
      "O_POSITIVE",
      "O_NEGATIVE",
    ]),

    unitsNeeded: z
      .string()
      .regex(
        /^\d+$/,
        "Enter a whole number"
      )
      .refine(
        (value) =>
          Number(value) >= 1 &&
          Number(value) <= 20,
        "Enter between 1 and 20 units"
      ),

    hospital: z.string().trim().min(2).max(150),

    city: z.string().trim().min(2).max(100),

    description: z.string().trim().max(1000),

    urgency: z.enum([
      "NORMAL",
      "URGENT",
      "CRITICAL",
    ]),

    deadlineDate: z.iso.date(),

    deadlineTime: z
      .string()
      .regex(
        /^([01]\d|2[0-3]):[0-5]\d$/,
        "Use HH:mm format"
      ),
  })
  .superRefine((data, ctx) => {
    const deadline = parseLocalDeadline(
      data.deadlineDate,
      data.deadlineTime
    );

    if (!deadline || deadline.getTime() <= Date.now()) {
      ctx.addIssue({
        code: "custom",
        path: ["deadlineDate"],
        message: "Choose a valid future deadline",
      });
    }
  });

export type BloodRequestFormData = z.infer<
  typeof bloodRequestFormSchema
>;
