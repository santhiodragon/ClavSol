// Instagram: guardamos só o nome de usuário (sem @ e sem link).
// Aceita o que a pessoa colar: "@usuario", "usuario", "instagram.com/usuario",
// "https://www.instagram.com/usuario/?igsh=..." — tudo vira "usuario".

const VALIDO = /^[a-z0-9._]{1,30}$/;

// Retorna: "" (campo vazio = sem Instagram), o usuário limpo, ou null (inválido)
export function normalizarInstagram(valor: string): string | null {
  let texto = valor.trim().toLowerCase();
  if (texto === "") return "";
  const link = texto.match(/instagram\.com\/([^/?#\s]+)/);
  if (link) texto = link[1];
  texto = texto.replace(/^@+/, "").replace(/\/+$/, "");
  return VALIDO.test(texto) ? texto : null;
}

export function linkInstagram(usuario: string) {
  return `https://www.instagram.com/${usuario}/`;
}
