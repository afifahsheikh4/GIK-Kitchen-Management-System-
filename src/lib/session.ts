// Lightweight session for the prototype (per spec: no password for students).
export type Session =
  | { role: "student"; reg_no: string }
  | { role: "admin" }
  | null;

const KEY = "giki_session";

export function getSession(): Session {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(s: Session) {
  if (s) localStorage.setItem(KEY, JSON.stringify(s));
  else localStorage.removeItem(KEY);
}

export function clearSession() {
  localStorage.removeItem(KEY);
}
