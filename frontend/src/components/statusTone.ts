export const STATUS_TONES = ["success", "info", "warning", "danger", "neutral"] as const;
export type StatusTone = (typeof STATUS_TONES)[number];
