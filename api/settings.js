// Configurações da loja e da conta.
// GET  → loja + e-mail do dono
// PUT  {store}                                → salva contatos, endereço, horários e pagamento
// POST {email, newPass, currentPass}          → troca login/senha (pede a senha atual)
import { adminHandler, body, q, send, fail, str, int, check, hash, createSession, bad } from './_lib.js';

const locked = () => process.env.LOCK_ACCOUNT === 'true';
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const phone = v => str(v, 20).replace(/\D/g, '');

export default adminHandler(['GET', 'PUT', 'POST'], async (req, res, user) => {
  if (req.method === 'GET') {
    const [s] = await q("SELECT value FROM settings WHERE key='store'");
    const [sec] = await q("SELECT count(*)::int AS fails, max(at) AS last FROM login_log WHERE NOT ok AND at > now() - interval '24 hours'");
    return send(res, 200, { store: s?.value || {}, email: user.email, accountLocked: locked(), security: sec });
  }
  const b = await body(req);
  if (req.method === 'PUT') {
    const s = b.store || {};
    const hours = Array.from({ length: 7 }, (_, i) => {
      const h = Array.isArray(s.hours) ? s.hours[i] : null;
      return Array.isArray(h) && TIME.test(h[0] || '') && TIME.test(h[1] || '') && h[0] < h[1] ? [h[0], h[1]] : [null, null];
    });
    const store = {
      card: int(s.card, 1, 24), cardNote: str(s.cardNote, 160), pix: str(s.pix, 160),
      wa: phone(s.wa), wa2: phone(s.wa2),
      ig: str(s.ig, 40).replace(/^@/, '').replace(/[^\w.]/g, ''), mail: str(s.mail, 120),
      addr: str(s.addr, 120), city: str(s.city, 60), hours
    };
    if ((store.wa && store.wa.length < 10) || (store.wa2 && store.wa2.length < 10)) throw bad('Confira o WhatsApp: use DDD + número.');
    if (store.mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(store.mail)) throw bad('E-mail da loja inválido.');
    if (!store.addr) throw bad('Informe o endereço.');
    await q("INSERT INTO settings(key,value) VALUES ('store',$1) ON CONFLICT (key) DO UPDATE SET value=$1", [JSON.stringify(store)]);
    return send(res, 200, { store });
  }
  // POST: conta (bloqueado durante o período de teste: LOCK_ACCOUNT=true na Vercel)
  if (locked()) return fail(res, 403, 'A troca de e-mail e senha está desativada durante o teste.');
  const [u] = await q('SELECT * FROM users WHERE id=$1', [user.id]);
  if (!await check(String(b.currentPass || ''), u.pass_hash)) return fail(res, 403, 'Senha atual incorreta.');
  const email = str(b.email, 120).toLowerCase() || u.email;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad('E-mail inválido.');
  const np = String(b.newPass || '');
  if (np && np.length < 8) throw bad('A nova senha precisa de 8 caracteres ou mais.');
  const [r] = await q(`UPDATE users SET email=$1, pass_hash=coalesce($2,pass_hash), token_version = token_version + (CASE WHEN $2::text IS NULL THEN 0 ELSE 1 END)
                       WHERE id=$3 RETURNING *`, [email, np ? await hash(np) : null, u.id]);
  await createSession(res, r, true);
  send(res, 200, { email: r.email });
});
