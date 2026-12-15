import type { Progress } from "./types";

// Average over the download phase, excluding bytes reused from staging.
export function estimate({ received, total }: NonNullable<Progress["transfer"]>, elapsed: number) {
  if (elapsed < 0.5 || received <= 0) return null;
  const rate = received / elapsed;
  return { rate, seconds: total > received ? Math.ceil((total - received) / rate) : null };
}
