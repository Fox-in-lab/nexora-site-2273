import { authClient } from './auth';
// Google sign-in through Runable only exists when the site runs on Runable.
if (import.meta.env.VITE_APPLICATION_ID) await (authClient as any).managedAuth.handleRedirect();
