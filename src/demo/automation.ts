/* Preview versions of the automatic checks in migration 20261224000007_owner_control.sql. */
export const normRef = (s: unknown) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const hasContact = (t: string) => /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(t) || /(https?:\/\/|www\.|wa\.me|whats\s*app)/i.test(t) || /(\+?92|0)[\s().-]*3([\s().-]*[0-9]){9}/.test(t);
