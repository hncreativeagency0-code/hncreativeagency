// Owner account, staff-admin limits, admin-made gigs, automatic gig approval and payment matching.
import { db, asUser, asAnon, expectFail, assert } from './harness.mjs';

const id = (n) => `${String(n).repeat(8)}-0000-4000-8000-000000000000`;
const [OWNER, STAFF, C, F, FAKE, F2] = [1, 2, 3, 4, 5, 6].map(id);
const one = async (sql, p) => (await db.query(sql, p)).rows[0];
const ownerEmail = (await one(`select email from platform_owner`)).email;
const signUp = (uid, email, role, confirmed = true) => db.query(
  `insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values ($1,$2,$3,$4)`,
  [uid, email, JSON.stringify({ role, full_name: email.split('@')[0] }), confirmed ? new Date() : null]);

// ---------- becoming the owner ----------
await signUp(OWNER, ownerEmail.toUpperCase(), 'client', false);
assert('owner email without verification is NOT admin', (await one(`select role from profiles where id=$1`, [OWNER])).role === 'client');
await db.query(`update auth.users set email_confirmed_at = now() where id=$1`, [OWNER]);
assert('verified owner email becomes admin', (await one(`select role from profiles where id=$1`, [OWNER])).role === 'admin');
assert('is_owner()', (await asUser(OWNER, `select is_owner() o`)).rows[0].o === true);
for (const [u, e, r] of [[STAFF, 'staff@x.com', 'client'], [C, 'c@x.com', 'client'], [F, 'f@x.com', 'freelancer'], [FAKE, 'fake@x.com', 'admin'], [F2, 'f2@x.com', 'freelancer']]) await signUp(u, e, r);
assert('other sign-ups never become admin', (await one(`select count(*)::int n from profiles where role='admin'`)).n === 1);
await expectFail('client changes owner email', () => asUser(C, `select set_owner_email('c@x.com')`));
await expectFail('client reads owner email', () => asUser(C, `select * from platform_owner`));
await expectFail('client writes owner email', () => asUser(C, `update platform_owner set email='c@x.com'`));

// ---------- staff admins ----------
await expectFail('client promotes itself', () => asUser(C, `select admin_set_role($1,'admin')`, [C]));
await asUser(OWNER, `select admin_set_role($1,'admin')`, [STAFF]);
assert('staff is admin but not owner', (await asUser(STAFF, `select is_admin() a, is_owner() o`)).rows.every((r) => r.a && !r.o));
await expectFail('staff changes owner email', () => asUser(STAFF, `select set_owner_email('staff@x.com')`));
await expectFail('staff adds an admin', () => asUser(STAFF, `select admin_set_role($1,'admin')`, [C]));
await expectFail('staff demotes owner', () => asUser(STAFF, `select admin_set_role($1,'client')`, [OWNER]));
await expectFail('staff suspends owner', () => asUser(STAFF, `select admin_set_user_status($1,'suspended','takeover')`, [OWNER]));
await expectFail('staff changes receiving accounts', () => asUser(STAFF, `select admin_set_setting('bank_instructions','{"iban":"PK00"}')`));
await expectFail('staff writes settings table', async () => { const r = await asUser(STAFF, `update platform_settings set value='0' returning key`); if (!r.rows.length) throw new Error('0 rows (RLS)'); });
await asUser(STAFF, `select admin_set_role($1,'client')`, [F2]);
await asUser(STAFF, `select admin_set_role($1,'freelancer')`, [F2]);
await asUser(OWNER, `select admin_set_setting('min_withdrawal','500')`);
assert('owner changes settings', Number((await one(`select value from platform_settings where key='min_withdrawal'`)).value) === 500);

// ---------- gigs ----------
const cat = (await one(`select id from categories where slug='graphic-design'`)).id;
const newGig = async (as, owner, title, desc = 'Professional design work. '.repeat(8)) => {
  const g = (await asUser(as, `insert into gigs (freelancer_id, category_id, title, description, cover_url) values ($1,$2,$3,$4,'x.png') returning id`, [owner, cat, title, desc])).rows[0].id;
  const p = (await asUser(as, `insert into gig_packages (gig_id, tier, name, price, delivery_days) values ($1,'basic','Basic',4000,3) returning id`, [g])).rows[0].id;
  return { g, p };
};
const publish = async (u, g) => (await asUser(u, `select publish_gig($1) s`, [g])).rows[0].s;
const good = await newGig(F, F, 'I will design a modern logo for your cafe');
assert('good gig goes live automatically', await publish(F, good.g) === 'published');
assert('admins told about it', (await one(`select count(*)::int n from notifications where user_id=$1 and title='Gig approved automatically'`, [OWNER])).n === 1);
for (const [label, extra] of [['phone', 'Call 0300-123 4567 now'], ['+92 phone', '+92 (300) 1234567'], ['email', 'mail me at a.b@gmail.com'], ['WhatsApp', 'message on Whats app'], ['link', 'see https://x.pk']]) {
  const b = await newGig(F, F, 'I will design a modern logo for your shop', 'Professional design work. '.repeat(8) + extra);
  assert(`gig with ${label} waits for review`, await publish(F, b.g) === 'pending_review');
}
const price = await newGig(F, F, 'I will design a modern logo for your farm', 'Work since 2019, 1920x1080 px, 100000 prints done. '.repeat(4));
assert('ordinary numbers are not taken for a phone', await publish(F, price.g) === 'published');
const weak = await newGig(F, F, 'Logo design for all people');
assert('weak title waits for review', await publish(F, weak.g) === 'pending_review');
await asUser(STAFF, `select admin_moderate_gig($1,false,'Stolen picture')`, [price.g]);
assert('rejected gig needs a person again', await publish(F, price.g) === 'pending_review');
await asUser(F, `update gigs set status='unpublished' where id=$1`, [price.g]);
assert('…even after pausing it first', await publish(F, price.g) === 'pending_review');
await asUser(OWNER, `select admin_set_setting('auto_approve_gigs','false')`);
const off = await newGig(F, F, 'I will design a modern logo for your firm');
assert('switch off → manual review', await publish(F, off.g) === 'pending_review');

const made = await newGig(OWNER, F2, 'I will edit short videos for your brand');
await asUser(OWNER, `select admin_moderate_gig($1,true)`, [made.g]);
assert('admin adds a live gig for a freelancer', (await one(`select status, starting_price from gigs where id=$1`, [made.g])).status === 'published');
await asUser(STAFF, `update gigs set title='I will edit short reels for your brand' where id=$1`, [made.g]);
assert('admin edit keeps the gig live', (await one(`select status from gigs where id=$1`, [made.g])).status === 'published');
assert('admin gig work is logged', (await one(`select count(*)::int n from audit_logs where entity_id=$1 and action in ('gig.insert','gig.update','gig.approve')`, [made.g])).n === 3);
await expectFail('admin gig for a client account', () => newGig(OWNER, C, 'I will edit short videos for your brand'));
await expectFail('freelancer adds gig for someone else', () => newGig(F, F2, 'I will edit short videos for your brand'));
await expectFail('freelancer edits another gig price', async () => { const r = await asUser(F, `update gig_packages set price=500 where gig_id=$1 returning id`, [made.g]); if (!r.rows.length) throw new Error('0 rows (RLS)'); });

// ---------- payments ----------
const order = async (pkg = good.p) => { const o = (await asUser(C, `select place_gig_order($1,'Please make it purple') id`, [pkg])).rows[0].id; return one(`select id, order_number, total_amount::float total from orders where id=$1`, [o]); };
const submit = (o, tid) => asUser(C, `select submit_bank_transfer($1,'Client',$2,$3)`, [o.id, tid, `${o.id}/${C}/p.png`]);
const status = async (o) => (await one(`select payment_status from orders where id=$1`, [o.id])).payment_status;
const receipts = async (rows, as = OWNER) => (await asUser(as, `select admin_add_receipts('bank',$1) r`, [JSON.stringify(rows)])).rows[0].r;

const o1 = await order(); await submit(o1, 'TXN-100-001');
assert('no receipt → waits', await status(o1) === 'awaiting_verification');
await expectFail('client adds a receipt', () => receipts([{ reference: 'TXN100001', amount: o1.total }], C));
await expectFail('client inserts a receipt directly', () => asUser(C, `insert into payment_receipts (channel, reference, amount) values ('bank','TXN100001',$1)`, [o1.total]));
assert('client cannot see receipts', (await asUser(C, `select count(*)::int n from payment_receipts`)).rows[0].n === 0);
await expectFail('client calls matcher', () => asUser(C, `select _match_payment($1)`, [o1.id]));
let r = await receipts([{ reference: 'txn100001', amount: o1.total }, { reference: 'OTHER-999', amount: 50 }]);
assert('receipt added later → verified', r.matched === 1 && r.added === 2 && await status(o1) === 'paid', JSON.stringify(r));
r = await receipts([{ reference: 'TXN100001', amount: o1.total }]);
assert('same receipt again is ignored', r.added === 0 && r.duplicates === 1 && r.matched === 0);

const o2 = await order(); await submit(o2, 'TXN 100 001');
assert('used receipt cannot pay a second order', await status(o2) === 'awaiting_verification');
await asUser(STAFF, `select admin_review_payment((select id from payments where order_id=$1),false,'Already used')`, [o2.id]);
await receipts([{ reference: 'TXN200002', amount: o2.total - 1 }]);
await submit(o2, 'TXN200002');
assert('wrong amount → waits', await status(o2) === 'awaiting_verification');

const o3 = await order(); await receipts([{ reference: 'TXN300003', amount: o3.total }]); await submit(o3, 'TXN300003');
assert('receipt first → verified at once', await status(o3) === 'paid');
assert('log shows the system, not the client', (await one(`select actor_id from audit_logs where action='payment.auto_verify' order by id desc limit 1`)).actor_id === null);

const o4 = await order(); await submit(o4, 'TXN400004');
await asUser(STAFF, `select admin_review_payment((select id from payments where order_id=$1),true)`, [o4.id]);
await receipts([{ reference: 'TXN400004', amount: o4.total }]);
const o5 = await order(); await submit(o5, 'TXN-400-004');
assert('TID approved by hand cannot be reused', await status(o5) === 'awaiting_verification');

await asUser(OWNER, `select admin_set_setting('auto_verify_payments','false')`);
const o6 = await order(); await receipts([{ reference: 'TXN600006', amount: o6.total }]); await submit(o6, 'TXN600006');
assert('switch off → waits', await status(o6) === 'awaiting_verification');

const o7 = await order();
await expectFail('client records own payment', () => asUser(C, `select admin_record_payment($1,'bank','CASH-7777')`, [o7.order_number]));
await expectFail('record with a used TID', () => asUser(OWNER, `select admin_record_payment($1,'bank','TXN 300 003')`, [o7.order_number]));
await asUser(OWNER, `select admin_record_payment($1,'bank','CASH-7777','Client')`, [` ${o7.order_number.toLowerCase()} `]);
assert('admin records a payment → order paid', await status(o7) === 'paid');
await expectFail('record twice', () => asUser(OWNER, `select admin_record_payment($1,'bank','CASH-8888')`, [o7.order_number]));
await expectFail('delete a used receipt', () => asUser(OWNER, `select admin_delete_receipt((select id from payment_receipts where reference='TXN300003'))`));
await asUser(OWNER, `select admin_delete_receipt((select id from payment_receipts where reference='OTHER-999'))`);
await expectFail('anon calls is-admin action', () => asAnon(`select admin_record_payment('x','bank','CASH-9999')`));

// ---------- changing the owner (SQL editor) ----------
await db.query(`select set_owner_email('staff@x.com')`);
assert('new owner takes over', (await asUser(STAFF, `select is_owner() o`)).rows[0].o && !(await asUser(OWNER, `select is_owner() o`)).rows[0].o);
console.log('owner checks done');
