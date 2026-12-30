import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { supabase, errorMessage } from '@/lib/supabase';
import { useToast } from '@/context/ToastContext';
import { Input } from '@/components/ui';

const CODE_LENGTH = 6;

/** One-time code box: checks the code by itself as soon as the last digit is typed, pasted or auto-filled. */
export function CodeInput({ id, onComplete, busy }: { id: string; onComplete: (code: string) => Promise<boolean>; busy: boolean }) {
  const [code, setCode] = useState('');
  const change = async (raw: string) => {
    const v = raw.replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (busy || v === code) return;
    setCode(v);
    if (v.length === CODE_LENGTH && !(await onComplete(v))) setCode('');
  };
  return <Input id={id} label="6-digit code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => change(e.target.value)} readOnly={busy} autoFocus className="text-center text-lg tracking-[0.4em]" hint={busy ? 'Checking…' : 'Checked automatically when you enter the last digit'} />;
}

/** Confirms a new account with the code from the email (the link in the same email works too). */
export function EmailCode({ email, next }: { email: string; next: string }) {
  const toast = useToast();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(60);
  useEffect(() => { window.scrollTo(0, 0); }, []); // the sign-up form above was longer
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  const verify = async (token: string) => {
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
    setBusy(false);
    if (error) { toast.error(/expired|invalid/i.test(error.message) ? 'That code is wrong or has expired. Check the newest email or send a new code.' : errorMessage(error)); return false; }
    toast.success('Email verified');
    nav(next, { replace: true });
    return true;
  };
  const resend = async () => {
    setWait(60);
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${window.location.origin}/app` } });
    if (error) toast.error(error); else toast.success('New code sent');
  };
  return (
    <div className="space-y-4">
      <MailCheck className="mx-auto h-12 w-12 text-brand" />
      <p className="text-center text-sm text-muted">We sent a code to <b className="text-navy dark:text-white">{email}</b>. Enter it here, or open the link in the email.</p>
      <CodeInput id="email-code" onComplete={verify} busy={busy} />
      <button type="button" onClick={resend} disabled={wait > 0} className="w-full text-center text-sm font-medium text-brand disabled:text-muted">{wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}</button>
    </div>
  );
}
