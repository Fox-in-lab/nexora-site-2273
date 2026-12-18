import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import type { Settings, QuoteInput, PublicProposal } from '../../shared/pricing';
export * from './auth-schema';

export const pricingSettings = sqliteTable('pricing_settings', {
  id: text('id').primaryKey(),
  data: text('data', { mode:'json' }).$type<Settings>().notNull(),
  updatedAt: integer('updated_at').notNull(),
});
export const quotes = sqliteTable('quotes', {
  id: text('id').primaryKey(), reference:text('reference').notNull(),
  data:text('data',{mode:'json'}).$type<QuoteInput>().notNull(),
  createdAt:integer('created_at').notNull(), updatedAt:integer('updated_at').notNull(),
  revision:integer('revision').notNull().default(1),
});
export const ledger = sqliteTable('project_ledger', {
  id:text('id').primaryKey(), quoteId:text('quote_id').notNull().references(()=>quotes.id),
  kind:text('kind',{enum:['expense','income']}).notNull(), category:text('category').notNull(),
  period:text('period',{enum:['development','recurring']}).notNull().default('development'),
  description:text('description').notNull(), amount:integer('amount_cents').notNull(),
  date:text('date').notNull(), createdAt:integer('created_at').notNull(),
});
export const proposalShares = sqliteTable('proposal_shares', {
  id:text('id').primaryKey(), quoteId:text('quote_id').references(()=>quotes.id),
  tokenHash:text('token_hash').notNull().unique(),
  snapshot:text('snapshot',{mode:'json'}).$type<PublicProposal>().notNull(),
  expiresAt:integer('expires_at').notNull(), revokedAt:integer('revoked_at'), createdAt:integer('created_at').notNull(),
});

/**
 * Define your database schema here, then apply it with `bun run db:push`
 * (from packages/web). Re-export any generated schema from this file
 * (e.g. Better Auth's auth-schema.ts) so drizzle generates complete migrations.
 * Table patterns and conventions: skills/app/references/api.md
 */
