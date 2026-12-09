# Tá Livre? — Módulos 1 e 2: login, cadastro e agenda

Agenda de shows para músicos e busca de substitutos livres na região.

Esta versão coloca no ar:

- o **banco de dados completo** (já com a busca e as regras de privacidade);
- o **login com Google**;
- o **cadastro inicial em 3 passos** (instrumentos → cidade e distância → nome e WhatsApp);
- a **Agenda** (módulo 2): calendário do mês, adicionar/editar/cancelar shows com horário, local e cachê, bloquear dias, lista de próximos shows e o botão "Está em dia";
- a tela de **Perfil** (editar, convidar músicos, sair, excluir conta);
- a página de **Termos e Privacidade** (LGPD);
- o app **instalável no celular** (PWA).

A aba Buscar aparece como "Em construção": ela chega no módulo 3.

**Custo: R$ 0.** Você não precisa instalar nada no computador nem usar terminal.
Separe 1 a 2 horas para fazer tudo com calma na primeira vez.

---

## Passo 1 — Criar o projeto no Supabase

1. Entre em **supabase.com** → **New project**.
2. Nome: `ta-livre`. Crie uma senha forte para o banco e **guarde** (num gerenciador de senhas).
3. Região: **South America (São Paulo)**.
4. Clique em **Create new project** e espere uns 2 minutos.

## Passo 2 — Criar o banco de dados

> **Seu projeto já está pronto: o Claude rodou os arquivos 001 e 002. Pule os passos 1, 2 e 4.** As chaves estão na conversa. As instruções abaixo ficam para o caso de você criar um projeto novo.

1. No menu da esquerda, abra **SQL Editor** → **New query**.
2. Abra o arquivo `supabase/migrations/001_inicial.sql` deste projeto, copie **todo** o conteúdo e cole lá.
3. Clique em **Run**. Deve aparecer "Success. No rows returned".
   Depois faça o mesmo com `002_excluir_minha_conta.sql` e `003_permissoes_agenda.sql`, nessa ordem.
4. Confira em **Table Editor**: devem existir as tabelas `cidades`, `instrumentos`, `perfis`, `eventos`, entre outras.

> Rode esse SQL **uma vez só**. Se rodar de novo, dá erro de "already exists", e isso não estraga nada.

## Passo 3 — Configurar o login com Google

Os nomes dos menus do Google mudam de vez em quando. Se algo estiver um pouco diferente, procure pelo nome parecido.

**3.1 Pegue o endereço de retorno no Supabase**

- Supabase → **Authentication** → **Sign In / Providers** → **Google**.
- Copie o **Callback URL** que aparece (algo como `https://abcd1234.supabase.co/auth/v1/callback`). Deixe essa aba aberta.

**3.2 Crie as credenciais no Google**

1. Entre em **console.cloud.google.com** com sua conta Google.
2. Crie um projeto novo chamado `Tá Livre`.
3. Vá em **Google Auth Platform** (ou "APIs e serviços" → "Tela de consentimento OAuth"):
   - Tipo de usuário: **Externo**.
   - Nome do app: `Tá Livre?`. E-mail de suporte: o seu.
   - Em **Público-alvo**, clique em **Publicar app** (senão só você consegue entrar).
4. Vá em **Clientes** (ou "Credenciais") → **Criar cliente** → tipo **Aplicativo da Web**.
5. Em **URIs de redirecionamento autorizados**, cole o Callback URL do passo 3.1.
6. Clique em **Criar**. Copie o **ID do cliente** e a **Chave secreta do cliente**.

**3.3 Cole no Supabase**

- Volte na aba do passo 3.1, ligue o **Enable**, cole o ID e a chave secreta e clique em **Save**.

## Passo 4 — Copiar as chaves do Supabase

Em **Project Settings**:

- **Data API** → copie o **Project URL**.
- **API Keys** → copie a **Publishable key** (começa com `sb_publishable_`).

## Passo 5 — Subir o código no GitHub

1. Descompacte o arquivo `ta-livre.zip` no seu computador.
2. No GitHub: **New repository** → nome `ta-livre` → marque **Private** → **Create repository**.
3. Clique no link **uploading an existing file**.
4. Abra a pasta `ta-livre` descompactada, selecione **tudo o que está dentro dela** e arraste para a página do GitHub.
5. Espere carregar e clique em **Commit changes**.

## Passo 6 — Publicar na Vercel

1. Entre em **vercel.com** com sua conta do GitHub → **Add New…** → **Project**.
2. Escolha o repositório `ta-livre` → **Import**.
3. Abra **Environment Variables** e cadastre as 2 variáveis:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | o Project URL (passo 4) |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | a Publishable key (passo 4) |

4. Clique em **Deploy** e espere uns 2 minutos.
5. Anote o endereço do app (algo como `https://ta-livre.vercel.app`).

## Passo 7 — Avisar o Supabase do endereço do app

Supabase → **Authentication** → **URL Configuration**:

- **Site URL**: `https://ta-livre.vercel.app` (use o seu endereço).
- **Redirect URLs** → **Add URL**: `https://ta-livre.vercel.app/**`
- **Save**.

## Passo 8 — Testar

1. Abra o endereço do app no celular.
2. Toque em **Entrar com Google** e complete os 3 passos do cadastro.
3. Veja a aba **Perfil**.
4. No Supabase → **Table Editor** → `perfis`: seu cadastro aparece lá.

**Instalar como app no celular:**

- **Android (Chrome):** menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
- **iPhone (Safari):** botão Compartilhar → **Adicionar à Tela de Início**.

---

## Quando chegar uma versão nova do código

1. Descompacte o zip novo.
2. No GitHub, abra o repositório `ta-livre` → **Add file** → **Upload files**.
3. Arraste de novo **tudo o que está dentro** da pasta. Os arquivos com o mesmo nome são substituídos.
4. Clique em **Commit changes**. A Vercel publica sozinha em 1 a 2 minutos.

Se a versão nova tiver SQL novo, eu aviso, e você roda só o arquivo novo no SQL Editor. **O módulo 2 não tem SQL novo.**

## Antes de divulgar

- [ ] Troque o e-mail de contato em `app/privacidade/page.tsx` (linha `EMAIL_CONTATO`). Dá para editar no próprio GitHub: abra o arquivo → ícone de lápis → altere → **Commit changes**. A Vercel publica sozinha em 1 a 2 minutos.
- [ ] Leia os Termos e a Política de Privacidade e ajuste ao seu caso. O ideal é um advogado revisar.
- [ ] Pesquise no INPI se o nome "Tá Livre?" está livre antes de investir em marca.

## Se algo der errado

| O que aparece | O que fazer |
|---|---|
| Google mostra `redirect_uri_mismatch` | O endereço do passo 3.2 (item 5) não é igual ao Callback URL do Supabase. Copie e cole de novo. |
| Volta para a tela inicial com "O login não foi concluído" | Confira o passo 7 (Site URL e Redirect URLs). |
| Google diz que o app "não está disponível" ou só você consegue entrar | Faltou **Publicar app** no passo 3.2 (item 3). |
| Página de erro falando em "Faltam variáveis de ambiente" | Confira o passo 6. Depois de corrigir: Vercel → **Deployments** → ⋯ → **Redeploy**. |
| Erro "Perfil não encontrado" | O SQL do passo 2 não foi rodado inteiro. Rode de novo em um projeto novo, ou me chame. |
| Supabase diz que o projeto está pausado | Projetos gratuitos sem uso por 7 dias pausam. Clique em **Restore project**. |

---

## Para quem programa (opcional)

```bash
cp .env.example .env.local   # preencha as chaves
npm install
npm run dev                  # http://localhost:3000
```

No Google e no Supabase, adicione também `http://localhost:3000/**` nas Redirect URLs.

**Stack:** Next.js 16 (App Router, `proxy.ts`), React 19, Tailwind CSS 4, Supabase (Postgres, Auth, RLS), zod, hospedagem na Vercel.

**Estrutura:**

```
app/
  entrar/            tela de entrada (login com Google)
  auth/callback/     retorno do Google
  onboarding/        cadastro inicial em 3 passos (e edição do perfil)
  (app)/agenda/      agenda: calendário, shows, bloqueios
  (app)/buscar/      busca (módulo 3)
  (app)/perfil/      perfil, convite, sair, excluir conta
  privacidade/       termos e política de privacidade
components/          botões e barra de abas
lib/                 conexão com Supabase, dados, datas, dinheiro, WhatsApp
supabase/migrations/ SQL do banco
proxy.ts             protege as páginas e renova a sessão
```

**Segurança:** toda regra de acesso está no banco (RLS + permissões por coluna). Eventos e bloqueios são privados. A busca (`buscar_disponiveis`) e o minicalendário (`dias_ocupados`) só devolvem dados públicos. A exclusão de conta usa a função `excluir_minha_conta` do banco, sem chave secreta no app.
