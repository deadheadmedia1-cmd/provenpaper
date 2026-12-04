export const REQUEST_KINDS = ["scheduled", "urgent", "custom_quote"] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

export const SERVICE_PUBLIC_STATUSES = [
  "active",
  "coming_soon",
  "in_training",
  "registration_pending",
  "temporarily_unavailable",
  "disabled",
] as const;
export type ServicePublicStatus = (typeof SERVICE_PUBLIC_STATUSES)[number];

export const DOCUMENT_TYPES = [
  "general",
  "affidavit",
  "power_of_attorney",
  "real_estate_loan",
  "hospital_facility",
  "employment_i9",
  "other",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const WITNESS_OPTIONS = ["none", "1", "2", "unsure"] as const;
export type WitnessOption = (typeof WITNESS_OPTIONS)[number];

export const PREFERRED_WINDOWS = [
  "morning",
  "afternoon",
  "evening",
  "asap",
] as const;
export type PreferredWindow = (typeof PREFERRED_WINDOWS)[number];

export const requestKindLabels: Record<RequestKind, string> = {
  scheduled: "Appointment",
  urgent: "Urgent request",
  custom_quote: "Custom quote",
};

export const serviceStatusLabels: Record<ServicePublicStatus, string> = {
  active: "Active",
  coming_soon: "Coming soon",
  in_training: "In training",
  registration_pending: "Registration pending",
  temporarily_unavailable: "Temporarily unavailable",
  disabled: "Disabled",
};

export const documentTypeLabels: Record<DocumentType, string> = {
  general: "General / other notarization",
  affidavit: "Affidavit or sworn statement",
  power_of_attorney: "Power of attorney",
  real_estate_loan: "Real estate or loan package",
  hospital_facility: "Hospital or senior facility",
  employment_i9: "Employment / Form I-9",
  other: "Other (describe)",
};

export const witnessLabels: Record<WitnessOption, string> = {
  none: "No witnesses",
  "1": "One witness",
  "2": "Two witnesses",
  unsure: "Not sure yet",
};

export const preferredWindowLabels: Record<PreferredWindow, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  asap: "As soon as possible",
};

export type ServiceRecord = {
  code: string;
  ron_gated?: boolean | null;
  active?: boolean | null;
  public_status?: string | null;
  requires_quote?: boolean | null;
};

export function resolvePublicStatus(service: ServiceRecord): ServicePublicStatus {
  const raw = service.public_status;
  if (raw && (SERVICE_PUBLIC_STATUSES as readonly string[]).includes(raw)) {
    return raw as ServicePublicStatus;
  }
  if (service.code === "loan") return "in_training";
  if (service.ron_gated || service.code === "online") return "registration_pending";
  if (service.active === false) return "disabled";
  return "active";
}

/** Scheduled live-slot booking. RON also needs the live flag. */
export function canScheduleService(
  service: ServiceRecord,
  ronLive: boolean,
): boolean {
  const status = resolvePublicStatus(service);
  if (status !== "active") return false;
  if (service.ron_gated && !ronLive) return false;
  return true;
}

/** Urgent / custom-quote inquiries — not disabled. */
export function canInquireService(service: ServiceRecord): boolean {
  return resolvePublicStatus(service) !== "disabled";
}

export function formatPrepNotes(input: {
  requestKind: RequestKind;
  signers: number;
  acts: number;
  documentType: DocumentType;
  documentOther?: string;
  witnesses: WitnessOption;
  addressStreet?: string;
  preferredWindow?: PreferredWindow;
  message?: string;
  ronAttestations?: {
    hasPhotoId?: boolean;
    cameraReady?: boolean;
    allSignersPresent?: boolean;
    notConfirmed?: boolean;
  };
}): string {
  const lines = [
    `Path: ${requestKindLabels[input.requestKind]}`,
    `Signers: ${input.signers}`,
    `Notarial acts: ${input.acts}`,
    `Document: ${
      input.documentType === "other" && input.documentOther
        ? input.documentOther
        : documentTypeLabels[input.documentType]
    }`,
    `Witnesses: ${witnessLabels[input.witnesses]}`,
  ];
  if (input.addressStreet) lines.push(`Address: ${input.addressStreet}`);
  if (input.preferredWindow) {
    lines.push(`Window: ${preferredWindowLabels[input.preferredWindow]}`);
  }
  if (input.message) lines.push(`Notes: ${input.message}`);
  if (input.ronAttestations) {
    lines.push(
      `RON attestations: ID ${input.ronAttestations.hasPhotoId ? "yes" : "no"}; camera ${input.ronAttestations.cameraReady ? "yes" : "no"}; live signers ${input.ronAttestations.allSignersPresent ? "yes" : "no"}; not-confirmed acknowledged ${input.ronAttestations.notConfirmed ? "yes" : "no"}`,
    );
  }
  return lines.join("\n");
}
