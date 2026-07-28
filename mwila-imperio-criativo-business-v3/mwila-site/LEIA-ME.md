# Mwila Império Criativo Business — Configuração

## O que mudou nesta versão

1. **Base de dados real (Supabase)** — clientes, projetos e pagamentos ficam guardados
   na nuvem, por empresa, em vez de desaparecerem ao actualizar a página.
2. **Autenticação real** — registo cria a tua empresa automaticamente; login usa
   email + palavra-passe verdadeiros (Supabase Auth). "Esqueci a palavra-passe" também funciona.
3. **Aba Projetos construída** — criar, editar, eliminar e filtrar projetos, associados
   a clientes.
4. **Site responsivo** — em telemóvel aparece um botão de menu (☰) que abre a barra
   lateral em gaveta; tabelas, grelhas e formulários adaptam-se ao ecrã pequeno.
5. **Botões mortos corrigidos** — "Exportar relatório" agora descarrega um CSV real;
   "Novo Projeto" abre o formulário de criação.
6. **Abas ainda por construir** (Serviços, Produtos, Pagamentos, Financeiro, Calendário,
   Relatórios, Ficheiros, Utilizadores, Configurações) mostram "Em breve" em vez de
   parecerem partidas — dizemos a verdade sobre o que ainda falta.

## Como ligar à tua base de dados (5 minutos)

1. Vai a **https://supabase.com**, cria conta gratuita e cria um novo projeto.
2. No painel do projeto: **SQL Editor → New query**. Cola todo o conteúdo do
   ficheiro `schema.sql` (incluído aqui) e carrega em **Run**.
3. Vai a **Project Settings → API**. Copia:
   - o **Project URL**
   - a chave **anon public**
4. Abre o ficheiro `db.js` e substitui:
   ```js
   const SUPABASE_URL = 'COLA_AQUI_O_TEU_PROJECT_URL';
   const SUPABASE_ANON_KEY = 'COLA_AQUI_A_TUA_ANON_PUBLIC_KEY';
   ```
5. Publica os ficheiros (Vercel, Netlify, ou onde já hospedas o site).
6. Abre `register.html`, cria a tua empresa, e já está — os dados persistem.

## Nota sobre confirmação de email

Por definição, o Supabase pede para confirmar o email antes do primeiro login.
Se quiseres testar sem esse passo (só em desenvolvimento): no painel Supabase vai a
**Authentication → Providers → Email** e desliga "Confirm email".

## Estrutura dos ficheiros

- `db.js` — liga ao Supabase; todas as páginas dependem dele.
- `schema.sql` — tabelas, segurança (RLS) e criação automática de empresa no registo.
- `icons.js` — ícones, barra lateral, menu mobile, sessão/logout.
- `index.html`, `register.html` — login e registo reais.
- `dashboard.html` — KPIs, gráficos e exportação, tudo com dados reais.
- `clientes.html` — CRUD completo de clientes e pagamentos.
- `projetos.html` — CRUD completo de projetos, ligados a clientes.

## Próximos passos sugeridos

Como escolheste **Projetos** como a aba mais urgente, foi essa que construí a seguir
à base de dados. As restantes abas em falta (Financeiro/Pagamentos, Calendário,
Relatórios…) posso construir da mesma forma, uma de cada vez — diz-me qual queres primeiro.
