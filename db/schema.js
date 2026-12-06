// Estrutura do banco (Postgres / Neon). Roda sozinha na primeira chamada da API.
// O mesmo conteúdo está em db/schema.sql para quem quiser rodar manualmente no console do Neon.
import bcrypt from 'bcryptjs';

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  token_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'calcado' CHECK (type IN ('calcado','roupa','calca','unico')),
  icon TEXT NOT NULL DEFAULT 'shoe',
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  color TEXT NOT NULL DEFAULT '',
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  promo NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (promo >= 0),
  sizes JSONB NOT NULL DEFAULT '{}'::jsonb,
  stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock INT NOT NULL DEFAULT 1 CHECK (min_stock >= 0),
  visible BOOLEAN NOT NULL DEFAULT true,
  featured BOOLEAN NOT NULL DEFAULT false,
  description TEXT NOT NULL DEFAULT '',
  img TEXT NOT NULL DEFAULT '',
  more JSONB NOT NULL DEFAULT '[]'::jsonb,
  cut BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_category_idx ON products(category_id);
CREATE INDEX IF NOT EXISTS products_visible_idx ON products(visible);
CREATE TABLE IF NOT EXISTS banners (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  position INT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);
CREATE TABLE IF NOT EXISTS login_log (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT '',
  ok BOOLEAN NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_log_at_idx ON login_log(at);
CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT PRIMARY KEY,
  fails INT NOT NULL DEFAULT 0,
  last_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

export const DEFAULT_STORE = {
  card: 10,
  cardNote: 'Parcelamos no cartão de crédito, direto na loja.',
  pix: 'PIX, dinheiro ou débito na retirada.',
  wa: '46999889412',
  wa2: '46999240152',
  ig: 'wallstreet.cth',
  mail: 'wallstreetcth@hotmail.com',
  addr: 'Rua Ibiporã, 601 · Centro',
  city: 'Pato Branco · PR',
  hours: [[null, null], ['09:00', '18:30'], ['09:00', '18:30'], ['09:00', '18:30'], ['09:00', '18:30'], ['09:00', '19:00'], ['09:00', '16:00']]
};

export const ICON = { calcado: 'shoe', roupa: 'tee', calca: 'tee', unico: 'bag' };
const CATS = [
  ['Tênis', 'calcado', 'shoe'], ['Bonés', 'unico', 'cap'], ['Camisetas', 'roupa', 'tee'], ['Calças e bermudas', 'calca', 'tee'],
  ['Kits e conjuntos', 'roupa', 'tee'], ['Moletons e jaquetas', 'roupa', 'hoodie'], ['Acessórios', 'unico', 'bag']
];
// [nome, marca, categoria, cor, preço, promo, tamanhos, estoque (tamanho único), mínimo, destaque, foto, mais fotos, sem fundo, descrição]
const PRODUCTS = [
  ['Air Max 95', 'Nike', 'Tênis', 'Cinza e preto', 1099.9, 0, { 42: 1 }, 0, 1, true, '/img/air-max-95.jpg', [], false, 'Par único no 42. Original, com caixa.'],
  ['Nike SB Dunk Low Pro QS', 'Nike', 'Tênis', 'Verde-água', 1299, 850, { 39: 1, 40: 1, 41: 2, 42: 1 }, 0, 2, true, '/img/sb-dunk-low-pro-qs.jpg', [], false, 'Camurça verde-água, swoosh cinza. Original, com caixa.'],
  ['Air Jordan 1 Retro OG University Red', 'Jordan', 'Tênis', 'Branco e vermelho', 880, 0, { 38: 1, 40: 1, 41: 1, 43: 1 }, 0, 2, true, '/img/aj1-university-red.jpg', [], false, 'Branco com detalhes University Red. Original, com caixa.'],
  ['Air Force 1 Supreme', 'Nike', 'Tênis', 'Branco', 1269.5, 0, { 40: 1, 42: 1 }, 0, 1, false, '/img/af1-supreme.jpg', [], false, 'Collab Nike × Supreme, todo branco.'],
  ['Air Force 1 ’07 WB', 'Nike', 'Tênis', 'Wheat', 899.9, 0, { 39: 1, 40: 2, 41: 1, 43: 1 }, 0, 2, false, '/img/af1-07-wb.jpg', [], false, 'Nobuck cor trigo com sola goma.'],
  ['Air Force 1', 'Nike', 'Tênis', 'Marrom', 899.9, 0, { 39: 1, 41: 1 }, 0, 2, false, '/img/af1-brown.jpg', [], false, 'Couro em tons de marrom.'],
  ['Adidas Forum Low', 'Adidas', 'Tênis', 'Branco e preto', 899.99, 0, { 38: 1, 39: 2, 40: 2, 41: 1, 42: 1 }, 0, 2, false, '/img/adidas-forum-low.jpg', [], false, 'Clássico do basquete com tira no tornozelo.'],
  ['Adidas Campus 00s', 'Adidas', 'Tênis', 'Branco e preto', 899.9, 0, { 37: 1, 39: 1, 40: 2, 42: 1 }, 0, 2, false, '/img/adidas-campus-00s.jpg', [], false, 'Silhueta chunky dos anos 2000.'],
  ['Boné Mr Bunny', 'Mr Bunny', 'Bonés', 'Rosa', 199.9, 0, {}, 3, 2, true, '/img/bone-mr-bunny.png', [], true, 'Aba curva, patch de coelho em relevo. Regulável.'],
  ['Kit Denim&Co', 'Denim&Co', 'Kits e conjuntos', 'Preto', 449.9, 0, { M: 1, G: 1 }, 0, 1, true, '/img/denim-kit.jpg', ['/img/denim-kit-costas.jpg', '/img/denim-kit-estampa.jpg', '/img/denim-kit-bolso.jpg'], false, 'Camisa e bermuda no preto, com a estampa Denim&Co nas costas e no bolso. Acompanha corrente.'],
  ['Oversized The Hopers', 'The Hopers', 'Camisetas', 'Off-white', 249.9, 0, { G: 1 }, 0, 1, false, '/img/hopers-oversized.jpg', ['/img/hopers-oversized-costas.jpg'], false, 'Estampa grande na frente e "Didico 10" nas costas. Modelagem oversized.'],
  ['Oversized Totanka', 'Totanka', 'Camisetas', 'Telha', 239.9, 0, { P: 1, G: 1 }, 0, 1, false, '/img/totanka-oversized.jpg', [], false, 'Veludo cotelê com bordado TTK no peito.'],
  ['Gola Polo The Hopers', 'The Hopers', 'Camisetas', 'Branca', 229.9, 0, { M: 1 }, 0, 1, false, '/img/hopers-polo.jpg', ['/img/hopers-polo-costas.jpg'], false, 'Malha texturizada, gola aberta, caimento ajustado.'],
  ['Camiseta Totanka Soul', 'Totanka', 'Camisetas', 'Preta', 189.9, 0, { M: 2, G: 1, GG: 1 }, 0, 2, false, '/img/totanka-soul.jpg', [], false, 'Estampa "Summer Totanka Soul" nas costas.'],
  ['Calça Cargo Totanka', 'Totanka', 'Calças e bermudas', 'Marrom', 359.9, 0, { 38: 1, 40: 2, 42: 1 }, 0, 2, false, '/img/totanka-cargo.jpg', [], false, 'Sarja com bolsos cargo e zíper dourado.']
];
const BANNERS = ['Parcelamos em até 10x', 'Novidades toda semana', 'Rua Ibiporã, 601 · Centro'];

/** Popula só o que estiver vazio. Nunca sobrescreve dados do dono. */
export async function seed(c) {
  const email = (process.env.ADMIN_EMAIL || 'dono@wallstreet.com').toLowerCase();
  const { rows: [u] } = await c.query('SELECT count(*)::int AS n FROM users');
  if (!u.n) {
    const pass = process.env.ADMIN_PASSWORD;
    if (!pass || pass.length < 8) throw Object.assign(new Error('Defina ADMIN_PASSWORD (8+ caracteres) para criar o primeiro acesso.'), { expose: true, status: 500 });
    await c.query('INSERT INTO users(email, pass_hash) VALUES ($1,$2) ON CONFLICT DO NOTHING', [email, await bcrypt.hash(pass, 10)]);
  }
  await c.query(`INSERT INTO settings(key, value) VALUES ('store', $1) ON CONFLICT (key) DO NOTHING`, [JSON.stringify(DEFAULT_STORE)]);

  const { rows: [k] } = await c.query('SELECT count(*)::int AS n FROM categories');
  if (k.n) return;
  await c.query('BEGIN');
  try {
    const ids = {};
    for (const [i, [name, type, icon]] of CATS.entries()) {
      const { rows } = await c.query('INSERT INTO categories(name,type,icon,position) VALUES ($1,$2,$3,$4) RETURNING id', [name, type, icon, i]);
      ids[name] = rows[0].id;
    }
    if (process.env.SEED_DEMO !== 'false') {
      for (const p of PRODUCTS) {
        await c.query(`INSERT INTO products(name,brand,category_id,color,price,promo,sizes,stock,min_stock,featured,img,more,cut,description)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
          [p[0], p[1], ids[p[2]], p[3], p[4], p[5], JSON.stringify(p[6]), p[7], p[8], p[9], p[10], JSON.stringify(p[11]), p[12], p[13]]);
      }
      for (const [i, t] of BANNERS.entries()) await c.query('INSERT INTO banners(title,active,position) VALUES ($1,true,$2)', [t, i]);
    }
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK'); throw e; }
}
