# Wall Street CTH — vitrine + painel do dono

Site oficial da Wall Street CTH (streetwear e sneakers · Pato Branco · PR).

- **`/`** — a loja: entrada com a porta de aço, parede de tênis iluminada, arara de roupas, tela do produto com fotos e tamanhos, sacola de separação e WhatsApp com mensagem pronta (dois atendimentos).
- **`/admin`** — painel do dono, com login. Esse link não aparece em nenhum lugar do site.

O dono cadastra os produtos (com foto tirada pelo celular e até 4 fotos extras), os preços, o estoque **por tamanho** e as promoções. Também escolhe o que aparece na vitrine. Toda mudança aparece no site na hora. Foto PNG sem fundo aparece flutuando na prateleira.

## Tecnologias

| Parte | O que usa |
|---|---|
| Front | HTML + CSS + JS (Vite), mobile first |
| API | Funções Node em `/api` (Vercel, região São Paulo) |
| Banco | **Neon Postgres**, projeto `wallstreet-cth`, região São Paulo |
| Fotos | Vercel Blob |
| Login | Senha com bcrypt e sessão em cookie `HttpOnly`. Depois de 5 tentativas erradas, bloqueia por 15 minutos |

## Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Nome | Para quê |
|---|---|
| `DATABASE_URL` | String de conexão do Neon (painel do Neon → Connect) |
| `JWT_SECRET` | Frase aleatória com 32 caracteres ou mais (assina o login) |
| `BLOB_READ_WRITE_TOKEN` | Criada sozinha quando um Blob Store é ligado ao projeto na Vercel |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Primeiro acesso ao painel (só usados com o banco vazio) |
| `LOCK_ACCOUNT` | `true` durante o teste: o dono não consegue trocar e-mail e senha. Troque para `false` quando ele contratar |

Se um dia você apontar para um banco vazio, a API cria as tabelas sozinha na primeira visita (`db/schema.sql` tem a estrutura).

## Rodar no computador

```bash
npm install
cp .env.example .env   # preencha DATABASE_URL, JWT_SECRET e ADMIN_PASSWORD
npm run dev            # http://localhost:3000  e  http://localhost:3000/admin
```

## Estrutura

```
api/            funções da API (public, login, session, products, bulk-promo, categories, banners, settings, upload)
db/             estrutura do banco + dados iniciais
src/            main.js (vitrine + painel) e style.css
public/         logo, foto da fachada e fotos iniciais dos produtos
index.html      página única (o /admin usa a mesma página)
vercel.json     rotas, região gru1 (São Paulo) e cabeçalhos de segurança
```

## Próximas versões (fora deste escopo)

Vendas, encomendas, faturamento e gráficos.
