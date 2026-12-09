// Lê as chaves públicas do Supabase (configuradas na Vercel).
// As duas são PÚBLICAS por natureza: a segurança dos dados vem das
// regras (RLS) que estão no banco, não do segredo dessas chaves.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chavePublica = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function supabaseConfig() {
  if (!url || !chavePublica) {
    throw new Error(
      "Faltam variáveis de ambiente: NEXT_PUBLIC_SUPABASE_URL e/ou " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Veja o passo 4 do README.",
    );
  }
  return { url, chavePublica };
}
