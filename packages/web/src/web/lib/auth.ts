import { createAuthClient } from 'better-auth/react';
import { managedAuthClient } from '@runablehq/managed-auth/client';

export function captureSession({response}:{response:Response}) {
  const token=response.headers.get('set-auth-token');
  if(token)sessionStorage.setItem('nexora-session',token);
}
export const authClient=createAuthClient({
  baseURL:window.location.origin,basePath:'/api/auth',
  fetchOptions:{auth:{type:'Bearer',token:()=>sessionStorage.getItem('nexora-session')??''}},
  plugins:import.meta.env.VITE_APPLICATION_ID?[managedAuthClient({applicationId:import.meta.env.VITE_APPLICATION_ID,issuer:import.meta.env.VITE_RUNABLE_AUTH_ISSUER})]:[],
});
export function sessionHeaders(){const token=(import.meta.env.VITE_APPLICATION_ID?(authClient as any).managedAuth.getToken():'') || sessionStorage.getItem('nexora-session');return token?{Authorization:`Bearer ${token}`}:{ };}