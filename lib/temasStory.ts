// Temas do story da agenda (o músico escolhe na hora de divulgar).
// Usado pelo servidor (desenho) e pela tela (bolinhas de cor).
// Temas que o músico escolhe — todos dentro da paleta do Tá Livre?
// (dourado, creme e escuro quente). A marca aparece em todos.
export type Tema = {
  fundo: string; // pode ser degradê
  cartao: string;
  borda: string;
  texto: string;
  suave: string;
  ouro: string; // cor de destaque (dias "parte do dia", número, marca)
  livre: string;
  botao: string;
  textoBotao: string;
  fundoLogo?: string; // círculo atrás do logo (só onde ele se perderia no fundo)
};
export const TEMAS: Record<string, Tema> = {
  noite: { fundo: "radial-gradient(circle at 50% 18%, #3a2a12 0%, #0f0d0b 55%)", cartao: "#1a1714", borda: "#2e2925", texto: "#f5efe6", suave: "#a89f94", ouro: "#f5b83d", livre: "#4ade80", botao: "#f5b83d", textoBotao: "#1a1208" },
  palco: { fundo: "radial-gradient(circle at 50% 0%, #6b2a14 0%, #2a120c 38%, #0f0b0a 70%)", cartao: "#1f1513", borda: "#3a2822", texto: "#f5efe6", suave: "#b8a59a", ouro: "#ffb347", livre: "#7ee787", botao: "#ffb347", textoBotao: "#1a1208" },
  madrugada: { fundo: "radial-gradient(circle at 50% 18%, #17324a 0%, #0b1016 60%)", cartao: "#111a23", borda: "#24323f", texto: "#f5efe6", suave: "#9fb0c0", ouro: "#f5b83d", livre: "#4ade80", botao: "#f5b83d", textoBotao: "#1a1208" },
  ouro: { fundo: "linear-gradient(180deg, #ffcb5c 0%, #f0a92a 100%)", cartao: "#fff4da", borda: "#e9c46c", texto: "#1a1208", suave: "#6b5228", ouro: "#7a4800", livre: "#166534", botao: "#1a1208", textoBotao: "#ffcb5c", fundoLogo: "#1a1208" },
  creme: { fundo: "linear-gradient(180deg, #faf6ef 0%, #efe5d6 100%)", cartao: "#ffffff", borda: "#e6dccd", texto: "#1a1208", suave: "#6b5f52", ouro: "#b77800", livre: "#15803d", botao: "#1a1208", textoBotao: "#f5b83d" },
};

export const ORDEM_TEMAS: { id: string; nome: string; amostra: string }[] = [
  { id: "noite", nome: "Noite", amostra: "linear-gradient(135deg, #3a2a12, #0f0d0b)" },
  { id: "palco", nome: "Palco", amostra: "linear-gradient(135deg, #6b2a14, #0f0b0a)" },
  { id: "madrugada", nome: "Madrugada", amostra: "linear-gradient(135deg, #17324a, #0b1016)" },
  { id: "ouro", nome: "Ouro", amostra: "linear-gradient(135deg, #ffcb5c, #f0a92a)" },
  { id: "creme", nome: "Creme", amostra: "linear-gradient(135deg, #faf6ef, #efe5d6)" },
];
