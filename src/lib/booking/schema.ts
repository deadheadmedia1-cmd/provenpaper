import { z } from "zod";
import {
  DOCUMENT_TYPES,
  PREFERRED_WINDOWS,
  REQUEST_KINDS,
  WITNESS_OPTIONS,
} from "./catalog";

export const bookingRequestSchema = z
  .object({
    requestKind: z.enum(REQUEST_KINDS).default("scheduled"),
    service: z.enum(["mobile", "online", "loan", "care"]),
    city: z.string().min(1).max(80),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startsAt: z.string().datetime({ offset: true }).optional(),
    preferredWindow: z.enum(PREFERRED_WINDOWS).optional(),
    acts: z.number().int().min(1).max(20),
    signers: z.number().int().min(1).max(10),
    documentType: z.enum(DOCUMENT_TYPES),
    documentOther: z.string().max(120).optional(),
    witnesses: z.enum(WITNESS_OPTIONS),
    addressStreet: z.string().max(200).optional(),
    fullName: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().min(7).max(30).optional(),
    message: z.string().max(2000).optional(),
    marketingOptIn: z.boolean().optional().default(false),
    ronHasPhotoId: z.boolean().optional().default(false),
    ronCameraReady: z.boolean().optional().default(false),
    ronAllSignersPresent: z.boolean().optional().default(false),
    ronNotConfirmed: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.requestKind === "scheduled" && !data.startsAt) {
      ctx.addIssue({
        code: "custom",
        message: "Choose an available time.",
        path: ["startsAt"],
      });
    }
    if (data.requestKind !== "scheduled" && !data.preferredWindow) {
      ctx.addIssue({
        code: "custom",
        message: "Choose a preferred time window.",
        path: ["preferredWindow"],
      });
    }
    if (data.requestKind === "urgent" && !data.phone?.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Phone is required for urgent requests.",
        path: ["phone"],
      });
    }
    if (
      data.service !== "online" &&
      (!data.addressStreet || data.addressStreet.trim().length < 5)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "A travel or meeting address is required.",
        path: ["addressStreet"],
      });
    }
    if (data.documentType === "other" && !data.documentOther?.trim()) {
      ctx.addIssue({
        code: "custom",
        message: "Please describe the document type.",
        path: ["documentOther"],
      });
    }
    if (data.service === "online") {
      if (!data.ronHasPhotoId) {
        ctx.addIssue({
          code: "custom",
          message: "Every signer must have a valid photo ID for online notarization.",
          path: ["ronHasPhotoId"],
        });
      }
      if (!data.ronCameraReady) {
        ctx.addIssue({
          code: "custom",
          message: "Confirm a camera, microphone, and stable internet for the session.",
          path: ["ronCameraReady"],
        });
      }
      if (!data.ronAllSignersPresent) {
        ctx.addIssue({
          code: "custom",
          message: "All signers must appear live on camera. We cannot notarize from a recording.",
          path: ["ronAllSignersPresent"],
        });
      }
      if (!data.ronNotConfirmed) {
        ctx.addIssue({
          code: "custom",
          message: "Acknowledge that this request is not a confirmed appointment.",
          path: ["ronNotConfirmed"],
        });
      }
    }
  });

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;
