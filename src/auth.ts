import { api } from './http-api';
export interface User { email: string }
const event = 'portfolio-auth-change';
export function onAuthStateChanged(callback: (user: User | null) => void) {
  let active = true;
  const check = () => { void api<User>('/api/auth/session').then(user => { if (active) callback(user); }).catch(() => { if (active) callback(null); }); };
  window.addEventListener(event, check); check();
  return () => { active = false; window.removeEventListener(event, check); };
}
export async function signInWithEmailAndPassword(email: string, password: string) { await api('/api/auth/login', 'POST', { email, password }); window.dispatchEvent(new Event(event)); }
export async function signOut() { await api('/api/auth/logout', 'POST', {}); window.dispatchEvent(new Event(event)); }
