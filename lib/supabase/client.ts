// Cliente Supabase para usar DENTRO do navegador (componentes "use client").
import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "@/lib/env";

export function criarClienteNavegador() {
  const { url, chavePublica } = supabaseConfig();
  return createBrowserClient(url, chavePublica);
}
