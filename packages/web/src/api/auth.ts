import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { expo } from '@better-auth/expo';
import { runableManagedAuth } from '@runablehq/managed-auth/server';
import { db } from './database';

export const adminEmail = 'mail@nexora-labs.tech';
export const auth = betterAuth({
  appName: 'Nexora',
  basePath: '/api/auth',
  baseURL: process.env.WEBSITE_URL,
  database: drizzleAdapter(db, { provider: 'sqlite' }),
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12 },
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [
    ...(process.env.WEBSITE_URL ? [new URL(process.env.WEBSITE_URL).origin] : []),
    'https://nexora-labs-as3.pages.dev',
    'https://nexora-labs.tech', 'https://www.nexora-labs.tech',
    'http://localhost:4200', 'http://127.0.0.1:4200',
  ],
  rateLimit: { enabled: true, window: 60, max: 30 },
  plugins: [
    ...(process.env.APPLICATION_ID && process.env.VITE_RUNABLE_AUTH_ISSUER
      ? runableManagedAuth({ applicationId: process.env.APPLICATION_ID, issuer: process.env.VITE_RUNABLE_AUTH_ISSUER })
      : []),
    expo(),
  ],
});