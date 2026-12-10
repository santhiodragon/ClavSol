// Funções de WhatsApp (funcionam no navegador e no servidor)

// Aceita "(11) 98765-4321", "11987654321", "+55 11 98765-4321"...
// Devolve no padrão do banco: "5511987654321". Ou null se for inválido.
export function normalizarWhatsApp(entrada: string): string | null {
  let digitos = entrada.replace(/\D/g, "");
  if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`;
  return /^55[1-9][0-9][0-9]{8,9}$/.test(digitos) ? digitos : null;
}

// "5511987654321" → "(11) 98765-4321"
export function formatarWhatsApp(numero: string): string {
  const local = numero.startsWith("55") ? numero.slice(2) : numero;
  const ddd = local.slice(0, 2);
  const resto = local.slice(2);
  const corte = resto.length === 9 ? 5 : 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

// Máscara enquanto a pessoa digita (sem o 55)
export function mascararWhatsApp(entrada: string): string {
  const d = entrada.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

// Link que abre a conversa no WhatsApp com a mensagem já escrita
export function linkWhatsApp(numero: string, mensagem: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}

// Mensagem pronta para chamar um músico para um freela
export function mensagemFreela(opcoes: {
  nome: string;
  instrumento?: string | null;
  data?: string | null; // "sáb, 19/12"
  horario?: string | null; // "das 21h às 23h"
  cidade?: string | null;
}): string {
  const primeiroNome = opcoes.nome.split(" ")[0];
  const partes = [`Oi, ${primeiroNome}! Te achei pelo app Tá Livre.`];
  if (opcoes.data) {
    const onde = opcoes.cidade ? ` em ${opcoes.cidade}` : "";
    const oque = opcoes.instrumento ? ` pra tocar ${opcoes.instrumento.toLowerCase()}` : "";
    const quando = opcoes.horario ? `${opcoes.data}, ${opcoes.horario},` : opcoes.data;
    partes.push(`Tenho um evento ${quando}${onde}. Você tá livre${oque}?`);
  } else {
    partes.push("Queria trocar uma ideia sobre um freela. Bora?");
  }
  return partes.join(" ");
}
