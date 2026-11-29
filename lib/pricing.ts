// 料金の元データ（lib/pricing.json）を表示用の文字列にする
import pricing from "./pricing.json";

export type PlanSlug = keyof typeof pricing.plans;

export const yen = (n: number) => `¥${n.toLocaleString("en-US")}`;

export const planPrice = (slug: PlanSlug, tier: "standard" | "hairmake") => yen(pricing.plans[slug][tier]);

export const fees = {
  weekend: yen(pricing.fees.weekend),
  overnight: yen(pricing.fees.overnight),
  travelOrigin: pricing.travelOrigin,
};

const all = Object.values(pricing.plans).flatMap((p) => [p.standard, p.hairmake]);
export const priceRange = `${yen(Math.min(...all))}〜${yen(Math.max(...all))}`;
