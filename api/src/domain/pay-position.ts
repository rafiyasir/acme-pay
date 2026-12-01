// How a salary compares with the median of its group (P8). The ±2% rule (P4) is applied in SQL.
export const PAY_POSITIONS = ['above', 'at', 'below'] as const;
export type PayPosition = (typeof PAY_POSITIONS)[number];
