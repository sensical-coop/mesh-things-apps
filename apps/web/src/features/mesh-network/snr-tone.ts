import type { SnrGrade } from "./model";

export const SNR_TONE: Record<SnrGrade, string> = {
  good: "text-status-lime-text",
  fair: "text-status-orange-text",
  weak: "text-status-rose-text",
};

export const SNR_FILL: Record<SnrGrade, string> = {
  good: "bg-status-lime-fill",
  fair: "bg-status-orange-fill",
  weak: "bg-status-rose-fill",
};
