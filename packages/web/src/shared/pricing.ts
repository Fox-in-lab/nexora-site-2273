import { z } from "zod";

const money = z.number().finite().min(0).max(1_000_000);
const percent = z.number().finite().min(0).max(90);
export const serviceSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  nameEn: z.string().min(1).max(120),
  description: z.string().max(700),
  descriptionEn: z.string().max(700),
  minimum: money,
  hours: z.number().min(0).max(10000),
  delivery: z.string().max(120),
});
export const settingsSchema = z.object({
  hourlyRate: money,
  internalHourlyCost: money,
  contingency: percent,
  targetMargin: percent,
  aiMultiplier: z.number().min(1).max(20),
  vat: z.number().min(0).max(40),
  paymentTerms: z.string().max(2000),
  paymentTermsEn: z.string().max(2000),
  services: z.array(serviceSchema).min(1).max(30),
});
export type Settings = z.infer<typeof settingsSchema>;
export const quoteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  clientName: z.string().trim().min(1).max(200),
  clientEmail: z.union([z.email(), z.literal("")]),
  serviceId: z.string().max(80),
  language: z.enum(["pt", "en"]),
  scope: z.string().max(8000),
  exclusions: z.string().max(4000),
  delivery: z.string().max(200),
  terms: z.string().max(4000),
  hours: z.number().finite().min(0).max(10000),
  hourlyRate: money,
  internalHourlyCost: money,
  developmentAi: money,
  infrastructure: money,
  otherCosts: money,
  minimumFee: money,
  contingency: percent,
  targetMargin: percent,
  aiMultiplier: z.number().min(1).max(20),
  discount: percent,
  vat: z.number().min(0).max(40),
  monthlyAiBudget: money,
  monthlyInfraCost: money,
  monthlyHours: z.number().finite().min(0).max(1000),
  status: z.enum(["draft", "sent", "accepted", "in-progress", "completed"]),
});
export type QuoteInput = z.infer<typeof quoteSchema>;
export const cents = (eur: number) => Math.round((eur + Number.EPSILON) * 100);
export const eur = (value: number) => value / 100;
export const currency = (value: number, language: "pt" | "en" = "pt") =>
  new Intl.NumberFormat(language === "pt" ? "pt-PT" : "en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(eur(value));

/** Money rounds in cents. Tax is not revenue; contingency is not an actual expense. */
export function calculateQuote(q: QuoteInput) {
  const laborCost = cents(q.hours * q.internalHourlyCost);
  const aiCost = cents(q.developmentAi);
  const nonAiCost = laborCost + cents(q.infrastructure) + cents(q.otherCosts);
  const aiSale = Math.ceil(aiCost * q.aiMultiplier);
  const feeBeforeDiscount =
    cents(q.hours * q.hourlyRate) +
    Math.ceil((cents(q.infrastructure) + cents(q.otherCosts)) / (1 - q.targetMargin / 100));
  const feeAfterDiscount = Math.round(feeBeforeDiscount * (1 - q.discount / 100));
  const cost = nonAiCost + aiCost;
  // Discount never touches AI. Non-AI must retain target margin; global margin is protected too.
  const marginFloor = Math.ceil(nonAiCost / (1 - q.targetMargin / 100));
  const base = Math.max(feeAfterDiscount, marginFloor) + aiSale;
  const contingency = Math.ceil((base * q.contingency) / 100);
  const net = Math.max(
    base + contingency,
    cents(q.minimumFee),
    Math.ceil(cost / (1 - q.targetMargin / 100)),
  );
  const tax = Math.round((net * q.vat) / 100);
  const monthlyCost = cents(
    q.monthlyAiBudget + q.monthlyInfraCost + q.monthlyHours * q.internalHourlyCost,
  );
  const monthlyAiSale = Math.ceil(cents(q.monthlyAiBudget) * q.aiMultiplier);
  const monthlyNonAi = Math.max(
    cents(q.monthlyHours * q.hourlyRate) +
      Math.ceil(cents(q.monthlyInfraCost) / (1 - q.targetMargin / 100)),
    Math.ceil(
      cents(q.monthlyInfraCost + q.monthlyHours * q.internalHourlyCost) /
        (1 - q.targetMargin / 100),
    ),
  );
  const monthlyNet = Math.max(
    monthlyAiSale + monthlyNonAi,
    Math.ceil(monthlyCost / (1 - q.targetMargin / 100)),
  );
  const monthlyTax = Math.round((monthlyNet * q.vat) / 100);
  return {
    laborCost,
    aiCost,
    nonAiCost,
    cost,
    aiSale,
    feeBeforeDiscount,
    feeAfterDiscount,
    marginFloor,
    base,
    contingency,
    net,
    tax,
    total: net + tax,
    profit: net - cost,
    margin: net ? ((net - cost) / net) * 100 : 0,
    discountLimited: feeAfterDiscount < marginFloor,
    monthlyCost,
    monthlyAiSale,
    monthlyNet,
    monthlyTax,
    monthlyTotal: monthlyNet + monthlyTax,
    monthlyProfit: monthlyNet - monthlyCost,
  };
}

export type PublicProposal = {
  kind?: "quote" | "catalog";
  services?: Array<{ name: string; description: string; minimum: number; delivery: string }>;
  hourlyRate?: number;
  reference: string;
  title: string;
  clientName: string;
  language: "pt" | "en";
  scope: string;
  exclusions: string;
  delivery: string;
  terms: string;
  net: number;
  tax: number;
  total: number;
  vat: number;
  monthlyNet: number;
  monthlyTax: number;
  monthlyTotal: number;
  monthlyAiAllowance: number;
  expiresAt: number;
  createdAt: number;
};
