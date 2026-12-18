import { z } from "zod";
import { eq, isNull } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { createHash, randomBytes } from "node:crypto";
import { db } from "../database";
import { proposalShares, pricingSettings } from "../database/schema";
import { admin } from "../middleware/admin";
import { base } from "../__core/app";
import { requireQuote } from "./backoffice";
import { calculateQuote, cents, type PublicProposal } from "../../shared/pricing";
import { initialSettings } from "../services/pricing-defaults";
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export const proposals = {
  createCatalog: admin
    .input(z.object({ days: z.number().int().min(1).max(90), language: z.enum(["pt", "en"]) }))
    .handler(async ({ input }) => {
      const [row] = await db
        .select()
        .from(pricingSettings)
        .where(eq(pricingSettings.id, "default"));
      const s = row?.data ?? initialSettings;
      const createdAt = Date.now();
      const expiresAt = createdAt + input.days * 86400000;
      const pt = input.language === "pt";
      const snapshot: PublicProposal = {
        kind: "catalog",
        reference: `NX-SERVICES-${new Date().getFullYear()}`,
        title: pt ? "Serviços e investimento" : "Services and investment",
        clientName: "",
        language: input.language,
        scope: pt
          ? "Valores de referência, sujeitos ao âmbito e a orçamento. Cada projeto é único. Os preços não incluem consumo recorrente, serviços de terceiros ou impostos não expressamente indicados."
          : "Starting prices, subject to scope and a tailored proposal. Every project is unique. Recurring usage, third-party services and taxes are not included unless expressly stated.",
        exclusions: "",
        delivery: "",
        terms: pt ? s.paymentTerms : s.paymentTermsEn,
        net: 0,
        tax: 0,
        total: 0,
        vat: s.vat,
        monthlyNet: 0,
        monthlyTax: 0,
        monthlyTotal: 0,
        monthlyAiAllowance: 0,
        expiresAt,
        createdAt,
        hourlyRate: cents(s.hourlyRate),
        services: s.services.map((service) => ({
          name: pt ? service.name : service.nameEn,
          description: pt ? service.description : service.descriptionEn,
          minimum: cents(service.minimum),
          delivery: service.delivery,
        })),
      };
      const token = randomBytes(32).toString("hex");
      const id = crypto.randomUUID();
      await db
        .insert(proposalShares)
        .values({
          id,
          quoteId: null,
          tokenHash: hash(token),
          snapshot,
          expiresAt,
          createdAt,
          revokedAt: null,
        });
      return { id, path: `/proposal/${token}`, expiresAt };
    }),
  listCatalogShares: admin.handler(() =>
    db
      .select({
        id: proposalShares.id,
        createdAt: proposalShares.createdAt,
        expiresAt: proposalShares.expiresAt,
        revokedAt: proposalShares.revokedAt,
      })
      .from(proposalShares)
      .where(isNull(proposalShares.quoteId)),
  ),
  createShare: admin
    .input(z.object({ quoteId: z.uuid(), days: z.number().int().min(1).max(90) }))
    .handler(async ({ input }) => {
      const quote = await requireQuote(input.quoteId);
      const q = quote.data;
      if (!q.scope.trim())
        throw new ORPCError("BAD_REQUEST", { message: "Define o âmbito antes de partilhar." });
      const price = calculateQuote(q);
      const createdAt = Date.now();
      const expiresAt = createdAt + input.days * 86400000;
      // Explicit allowlist: NEVER return quote data/costs/config to the public endpoint.
      const snapshot: PublicProposal = {
        reference: quote.reference,
        title: q.title,
        clientName: q.clientName,
        language: q.language,
        scope: q.scope,
        exclusions: q.exclusions,
        delivery: q.delivery,
        terms: q.terms,
        net: price.net,
        tax: price.tax,
        total: price.total,
        vat: q.vat,
        monthlyNet: price.monthlyNet,
        monthlyTax: price.monthlyTax,
        monthlyTotal: price.monthlyTotal,
        monthlyAiAllowance: price.monthlyAiSale,
        expiresAt,
        createdAt,
      };
      const token = randomBytes(32).toString("hex");
      const id = crypto.randomUUID();
      await db
        .insert(proposalShares)
        .values({
          id,
          quoteId: quote.id,
          tokenHash: hash(token),
          snapshot,
          expiresAt,
          createdAt,
          revokedAt: null,
        });
      return { id, path: `/proposal/${token}`, expiresAt };
    }),
  revoke: admin.input(z.object({ id: z.uuid() })).handler(async ({ input }) => {
    const [row] = await db
      .update(proposalShares)
      .set({ revokedAt: Date.now() })
      .where(eq(proposalShares.id, input.id))
      .returning();
    if (!row) throw new ORPCError("NOT_FOUND");
    return { ok: true };
  }),
  getPublic: base
    .input(z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }))
    .handler(async ({ input }) => {
      const [row] = await db
        .select()
        .from(proposalShares)
        .where(eq(proposalShares.tokenHash, hash(input.token)));
      if (!row || row.revokedAt !== null || row.expiresAt <= Date.now())
        throw new ORPCError("NOT_FOUND", {
          message: "Esta proposta não está disponível ou já expirou.",
        });
      return row.snapshot;
    }),
};
