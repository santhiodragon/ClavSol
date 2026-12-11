// Cliente Supabase SEM login (visitante do link da agenda e imagem de
// prévia do WhatsApp). Só alcança as funções liberadas para "anon".
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "@/lib/env";

export function criarClientePublico() {
  const { url, chavePublica } = supabaseConfig();
  return createClient(url, chavePublica, { auth: { persistSession: false, autoRefreshToken: false } });
}
