import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Zap } from 'lucide-react';
import { supabase, rpc } from '@/lib/supabase';
import { useAsync, useSettings, q, type PaymentChannel } from '@/lib/hooks';
import { useToast } from '@/context/ToastContext';
import { CHANNEL_META } from '../app/Checkout';
import { Badge, Button, Card, ErrorBox, Input, Modal, PageLoader, Select, Textarea } from '@/components/ui';
import { dateTime, money } from '@/lib/utils';
import { Table, useAct } from './Admin';
import { parseReceipts } from '@/lib/receipts';

const CHANNELS = ['bank', 'jazzcash', 'easypaisa', 'raast'] as const;
interface Receipt { id: string; channel: PaymentChannel; reference: string; amount: number; payment_id: string | null; created_at: string }

const ChannelSelect = ({ id, value, onChange }: { id: string; value: PaymentChannel; onChange: (c: PaymentChannel) => void }) => (
  <Select id={id} label="Received in" value={value} onChange={(e) => onChange(e.target.value as PaymentChannel)}>
    {CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_META[c].name}</option>)}
  </Select>
);

/** Payments → Receipts: the admin pastes TIDs and amounts from the real statement; matching payments are approved. */
export function ReceiptsPanel() {
  const toast = useToast();
  const settings = useSettings();
  const { data, loading, error, reload } = useAsync(() => q(supabase.from('payment_receipts').select('*').order('created_at', { ascending: false }).limit(200)) as Promise<Receipt[]>, []);
  const { act, busy } = useAct(reload);
  const [channel, setChannel] = useState<PaymentChannel>('jazzcash');
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const { rows, bad } = useMemo(() => parseReceipts(text), [text]);
  const save = async () => {
    setSaving(true);
    try {
      const r = await rpc<{ added: number; duplicates: number; matched: number }>('admin_add_receipts', { p_channel: channel, p_rows: rows });
      toast.success(`${r.added} added${r.duplicates ? `, ${r.duplicates} already there` : ''} · ${r.matched} payment${r.matched === 1 ? '' : 's'} approved`);
      setText(''); reload();
    } catch (e) { toast.error(e); } finally { setSaving(false); }
  };
  return (
    <div className="space-y-4">
      <Card className="space-y-4 p-5">
        <div>
          <h2 className="flex items-center gap-2 font-heading font-semibold"><Zap className="h-4 w-4 text-brand" />Add money you received</h2>
          <p className="mt-1 text-sm text-muted">Copy each transaction ID and amount from your own statement or app, one per line. When a client enters the same ID for the same amount, their order is approved automatically.</p>
          {settings.data && !settings.data.auto_verify_payments && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">Automatic verification is off, so receipts are saved but nothing is approved. The owner can switch it on in Settings → Automation.</p>}
        </div>
        <div className="max-w-xs"><ChannelSelect id="receipt-channel" value={channel} onChange={setChannel} /></div>
        <Textarea id="receipt-rows" label="Transaction ID and amount" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={'TID123456789  5000\nTID987654321  12,500'} />
        {bad.length > 0 && <p className="text-sm text-red-500">Can’t read: {bad.slice(0, 3).map((b) => `“${b}”`).join(', ')}{bad.length > 3 && ` and ${bad.length - 3} more`}. Write the ID, a space, then the amount.</p>}
        {rows.length > 0 && <ul className="max-h-40 overflow-y-auto rounded-xl bg-slate-50 p-3 text-sm dark:bg-navy-900">{rows.map((r) => <li key={r.reference} className="flex justify-between gap-4"><span className="break-all font-mono">{r.reference}</span><b>{money(r.amount)}</b></li>)}</ul>}
        <Button onClick={save} loading={saving} disabled={!rows.length || bad.length > 0}><Plus className="h-4 w-4" />Save {rows.length || ''} receipt{rows.length === 1 ? '' : 's'}</Button>
      </Card>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading ? <PageLoader /> : (
        <Table head={['Added', 'Received in', 'Transaction ID', 'Amount', 'Status', '']} empty={!data?.length}>
          {data?.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap text-muted">{dateTime(r.created_at)}</td>
              <td>{CHANNEL_META[r.channel].name}</td>
              <td className="font-mono text-xs">{r.reference}</td>
              <td className="font-medium">{money(r.amount)}</td>
              <td><Badge tone={r.payment_id ? 'green' : 'slate'}>{r.payment_id ? 'Used for an order' : 'Not used yet'}</Badge></td>
              <td>{!r.payment_id && <Button size="sm" variant="ghost" aria-label="Delete receipt" loading={busy === r.id} onClick={() => act(r.id, () => rpc('admin_delete_receipt', { p_receipt: r.id }), 'Receipt deleted')}><Trash2 className="h-4 w-4 text-red-500" /></Button>}</td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

/** For a client who paid directly and did not submit the payment on the website. */
export function RecordPayment({ onDone }: { onDone: () => void }) {
  const toast = useToast();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ order: '', channel: 'bank' as PaymentChannel, reference: '', payer: '' });
  const [order, setOrder] = useState<{ order_number: string; title: string; total_amount: number } | null>(null);
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); if (p.order !== undefined) setOrder(null); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (!order) {
        // Step 1: show the order and its amount before anything is marked as paid
        const { data, error } = await supabase.from('orders').select('order_number,title,total_amount').eq('order_number', f.order.trim().toUpperCase()).maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('Order not found. Check the number, for example HN-2612-1001.');
        setOrder(data); return;
      }
      const id = await rpc<string>('admin_record_payment', { p_order_number: order.order_number, p_channel: f.channel, p_reference: f.reference.trim(), p_payer_name: f.payer.trim() || null });
      toast.success('Payment added — order started');
      setOpen(false); onDone(); nav(`/admin/orders/${id}`);
    } catch (err) { toast.error(err); } finally { setBusy(false); }
  };
  return (
    <>
      <Button onClick={() => { setF({ order: '', channel: 'bank', reference: '', payer: '' }); setOrder(null); setOpen(true); }}><Plus className="h-4 w-4" />Add payment</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add a payment">
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-muted">Use this when a client paid you directly. Check that the money has arrived first.</p>
          <Input id="rp-order" label="Order number" placeholder="HN-2612-1001" value={f.order} onChange={(e) => set({ order: e.target.value })} required />
          {order && <>
            <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-navy-900"><p className="font-medium">{order.title}</p><p className="mt-1">Amount to receive: <b>{money(order.total_amount)}</b></p></div>
            <ChannelSelect id="rp-channel" value={f.channel} onChange={(channel) => set({ channel })} />
            <Input id="rp-ref" label="Transaction ID" value={f.reference} onChange={(e) => set({ reference: e.target.value })} minLength={4} maxLength={80} required />
            <Input id="rp-payer" label="Paid by (optional)" value={f.payer} onChange={(e) => set({ payer: e.target.value })} maxLength={80} />
          </>}
          <Button type="submit" className="w-full" loading={busy}>{order ? `Confirm ${money(order.total_amount)} received` : 'Find order'}</Button>
        </form>
      </Modal>
    </>
  );
}
