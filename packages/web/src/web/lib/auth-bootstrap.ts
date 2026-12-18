import { authClient } from './auth';
// Google sign-in through Runable only exists when the site runs on Runable.
const managed = (authClient as any).managedAuth;
if (managed?.handleRedirect) await managed.handleRedirect();
