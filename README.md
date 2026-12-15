# ProCondominios

Plataforma web de gestão condominial multi-portais (Landing Page comercial, Portal do Síndico/Gestor, Portal do Vistoriador, Portal do Condômino e Painel SaaS de Gerenciamento de Clientes), hospedada no **Firebase Hosting** com backend em **Supabase**.

---

## Stack e Arquitetura

- **Frontend:** HTML5, CSS3 e JavaScript moderno com **ES Modules nativos** (`<script type="module">`), sem necessidade de bundler (`Webpack`/`Vite`).
- **Carregamento sob demanda:** Visitantes não autenticados carregam apenas a Landing Page e a tela de login (`src/landing/entry.js`). O núcleo do sistema (`src/app/main.js`) e as bibliotecas de exportação (`xlsx`, `qrcode-generator`) são carregados dinamicamente apenas quando há sessão ativa, `?impersonate=` ou após o login.
- **Backend / Banco de Dados:** Supabase (PostgreSQL, Auth e Storage). O schema SQL está em `supabase_schema.sql`.
- **Hospedagem:** Firebase Hosting (projeto `procondominios-41542`).

---

## Estrutura do Projeto

```text
.
├── index.html                        # Ponto de entrada (carrega config.js e src/boot.js)
├── config.js                         # Credenciais públicas Supabase, WhatsApp e planos
├── styles.css                        # Estilos globais da Landing e do sistema
├── manifest.json / sw.js / icon.svg  # Metadados PWA e ícone
├── firebase.json / .firebaserc       # Configuração do Firebase Hosting
├── supabase_schema.sql               # Schema completo do banco no Supabase
├── gerenciamentoclientes/            # Painel SaaS administrativo (isolado)
│   ├── index.html
│   └── admin.js
├── .github/workflows/
│   ├── firebase-hosting-merge.yml    # Deploy automático no Firebase ao dar push na main
│   └── daily-backup.yml              # Backup diário (21h BRT) com retenção de 10 dias
└── src/
    ├── boot.js                       # Roteador inicial (público vs. núcleo logado)
    ├── config/
    │   └── supabase.js               # Cliente único do Supabase
    ├── data/
    │   └── condo-data.js             # Persistência local (LocalStorage) e chamadas cloud
    ├── landing/
    │   ├── entry.js                  # Entrypoint público (Landing + Login)
    │   ├── landing.js                # Landing Page comercial e simuladores
    │   └── bridge.js                 # Exposição em window dos handlers públicos
    ├── app/
    │   ├── main.js                   # Entrypoint do núcleo logado (carregado sob demanda)
    │   ├── state.js                  # Estado global centralizado (AppState)
    │   ├── render.js                 # Roteador de renderização (público / logado)
    │   ├── auth.js                   # Login, cadastro de síndico, logout e troca de senha
    │   ├── shell.js                  # Layout logado (sidebar, topbar, navegação)
    │   ├── bridge.js                 # Exposição em window dos handlers inline do sistema
    │   ├── cloud-sync.js             # Sincronização periódica e Modo Espião (?impersonate=)
    │   ├── permissions.js            # Controle de permissões (Gestor / Vistoriador)
    │   ├── headings.js               # Títulos de páginas e espaços disponíveis
    │   ├── url-nav.js                # Navegação por query params (?portal=, ?secao=, ?plano=)
    │   └── modules/                  # Módulos de domínio (condos, vistorias, chamados, etc.)
    └── utils/                        # Formatação, máscaras, ícones, modais, toasts, vendor CDN
```

---

## Como Rodar Localmente

Como o projeto usa ES Modules nativos, é necessário servir os arquivos via HTTP (não abrir diretamente via `file://`).

```bash
python -m http.server 8080
```

Acesse:
- **Aplicação principal:** `http://127.0.0.1:8080/`
- **Painel SaaS (Gerenciamento de Clientes):** `http://127.0.0.1:8080/gerenciamentoclientes/`

---

## Deploy (Firebase Hosting)

O deploy para produção é automático via GitHub Actions (`.github/workflows/firebase-hosting-merge.yml`) a cada `push` na branch `main`.

- **Secret necessário no GitHub:** `FIREBASE_SERVICE_ACCOUNT_PROCONDOMINIOS_41542`

---

## Backup Diário Automático

O workflow `.github/workflows/daily-backup.yml` executa todos os dias às **21:00 (horário de Brasília, `00:00 UTC`)** ou manualmente via **Actions → Daily Backup (Code + Supabase) → Run workflow**.

- **Armazenamento:** pasta `backups/YYYY-MM-DD/` na branch dedicada `backups` (não dispara deploy no Firebase Hosting e é ignorada pelo `firebase.json`).
- **Conteúdo:**
  - `code-YYYY-MM-DD.tar.gz` — snapshot do código da `main`
  - `supabase-db-YYYY-MM-DD.sql.gz` (ou `.sql.gz.enc` se criptografado) — dump completo do Supabase via `pg_dump`
- **Retenção:** mantém automaticamente apenas os **10 últimos dias**, removendo backups mais antigos.
- **Secrets no GitHub (`Settings → Secrets and variables → Actions`):**
  - `SUPABASE_DB_URL` *(obrigatório para o dump do banco — usar a URI do Shared/Session pooler compatível com IPv4)*
  - `BACKUP_ENCRYPTION_KEY` *(opcional — se definido, criptografa o `.sql.gz` com AES-256 via OpenSSL)*

### Restaurar um backup criptografado (caso use `BACKUP_ENCRYPTION_KEY`)

```bash
openssl enc -d -aes-256-cbc -pbkdf2 -in supabase-db-YYYY-MM-DD.sql.gz.enc -out supabase-db-YYYY-MM-DD.sql.gz
gunzip supabase-db-YYYY-MM-DD.sql.gz
```
