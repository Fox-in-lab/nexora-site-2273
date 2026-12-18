import { z } from "zod";
import { eq, desc, and } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { db } from "../database";
import { pricingSettings, quotes, ledger, proposalShares } from "../database/schema";
import { admin } from "../middleware/admin";
import { settingsSchema, quoteSchema, cents } from "../../shared/pricing";
import { initialSettings } from "../services/pricing-defaults";

const idInput = z.object({ id: z.uuid() });
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const d = new Date(value + "T00:00:00Z");
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }, "Data inválida");
export async function requireQuote(id: string) {
  const [row] = await db.select().from(quotes).where(eq(quotes.id, id));
  if (!row) throw new ORPCError("NOT_FOUND", { message: "Orçamento não encontrado." });
  return row;
}
export const backoffice = {
  settings: admin.handler(async () => {
    await db
      .insert(pricingSettings)
      .values({ id: "default", data: initialSettings, updatedAt: Date.now() })
      .onConflictDoNothing();
    const [row] = await db.select().from(pricingSettings).where(eq(pricingSettings.id, "default"));
    return row.data;
  }),
  updateSettings: admin.input(settingsSchema).handler(async ({ input }) => {
    await db
      .insert(pricingSettings)
      .values({ id: "default", data: input, updatedAt: Date.now() })
      .onConflictDoUpdate({
        target: pricingSettings.id,
        set: { data: input, updatedAt: Date.now() },
      });
    return input;
  }),
  listQuotes: admin.handler(() => db.select().from(quotes).orderBy(desc(quotes.updatedAt))),
  getQuote: admin.input(idInput).handler(async ({ input }) => {
    const row = await requireQuote(input.id);
    const entries = await db
      .select()
      .from(ledger)
      .where(eq(ledger.quoteId, input.id))
      .orderBy(desc(ledger.createdAt));
    const shares = await db
      .select({
        id: proposalShares.id,
        expiresAt: proposalShares.expiresAt,
        revokedAt: proposalShares.revokedAt,
        createdAt: proposalShares.createdAt,
      })
      .from(proposalShares)
      .where(eq(proposalShares.quoteId, input.id))
      .orderBy(desc(proposalShares.createdAt));
    return { ...row, entries, shares };
  }),
  saveQuote: admin
    .input(
      z.object({
        id: z.uuid().optional(),
        revision: z.number().int().optional(),
        data: quoteSchema,
      }),
    )
    .handler(async ({ input }) => {
      const now = Date.now();
      if (input.id) {
        const old = await requireQuote(input.id);
        if (input.revision !== old.revision)
          throw new ORPCError("CONFLICT", {
            message: "Este orçamento foi atualizado noutra janela. Recarrega antes de guardar.",
          });
        const [row] = await db
          .update(quotes)
          .set({ data: input.data, updatedAt: now, revision: old.revision + 1 })
          .where(and(eq(quotes.id, input.id), eq(quotes.revision, old.revision)))
          .returning();
        if (!row) throw new ORPCError("CONFLICT");
        return row;
      }
      const id = crypto.randomUUID();
      const reference = `NX-${new Date().getFullYear()}-${id.slice(0, 8).toUpperCase()}`;
      const [row] = await db
        .insert(quotes)
        .values({ id, reference, data: input.data, createdAt: now, updatedAt: now, revision: 1 })
        .returning();
      return row;
    }),
  addEntry: admin
    .input(
      z.object({
        quoteId: z.uuid(),
        kind: z.enum(["expense", "income"]),
        period: z.enum(["development", "recurring"]),
        category: z.enum([
          "labor",
          "ai-development",
          "ai-runtime",
          "infrastructure",
          "other",
          "payment",
        ]),
        description: z.string().trim().min(1).max(500),
        amount: z.number().finite().positive().max(1_000_000),
        date: dateSchema,
      }),
    )
    .handler(async ({ input }) => {
      await requireQuote(input.quoteId);
      const amount = cents(input.amount);
      if (amount < 1) throw new ORPCError("BAD_REQUEST", { message: "O valor mínimo é €0,01." });
      const [row] = await db
        .insert(ledger)
        .values({ ...input, id: crypto.randomUUID(), amount, createdAt: Date.now() })
        .returning();
      return row;
    }),
  removeEntry: admin.input(idInput).handler(async ({ input }) => {
    const [row] = await db.delete(ledger).where(eq(ledger.id, input.id)).returning();
    if (!row) throw new ORPCError("NOT_FOUND");
    return { ok: true };
  }),
};
