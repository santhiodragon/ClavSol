import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import localFont from "next/font/local";
import { Abertura } from "@/components/Abertura";
import { SonsGlobais } from "@/components/SonsGlobais";
import "./globals.css";

// Fonte Geist hospedada junto com o app (não depende do Google Fonts)
// Fonte só do nome "Tá Livre" na logo: Outfit (SIL OFL 1.1, ver app/fontes)
const fonteLogo = localFont({
  src: "./fontes/outfit-600.woff2",
  weight: "600",
  display: "swap",
  variable: "--fonte-logo",
});

export const metadata: Metadata = {
  // Endereço oficial: as prévias de link (WhatsApp, Instagram…) usam ele
  metadataBase: new URL("https://clav-sol.vercel.app"),
  title: "Tá Livre? — o melhor amigo do músico",
  description:
    "Organize sua agenda de shows e ache músicos livres na sua região em segundos.",
  applicationName: "Tá Livre?",
  appleWebApp: { capable: true, title: "Tá Livre?", statusBarStyle: "black-translucent" },
  // Prévia ao compartilhar o link (a imagem vem de app/opengraph-image.png)
  openGraph: {
    type: "website",
    siteName: "Tá Livre?",
    locale: "pt_BR",
    title: "Tá Livre? — o melhor amigo do músico",
    description: "Organize sua agenda de shows e ache músicos livres na sua região em segundos.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f0d0b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${GeistSans.variable} ${fonteLogo.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* A abertura toca toda vez que o site é aberto. Só pula na volta do
            login com o Google (o BotaoGoogle deixa essa marca antes de sair),
            para não aparecer duas vezes seguidas, e quando a pessoa chega
            tocando num aviso do celular (vai direto ao ponto). */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('pular-abertura')||/[?&]aviso=/.test(location.search)){sessionStorage.removeItem('pular-abertura');document.documentElement.classList.add('sem-abertura')}}catch(e){}",
          }}
        />
        {/* App instalável: guarda o aviso de instalação do navegador (ele chega
            cedo, antes do resto da página carregar) e registra o service worker */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__instalar=e;window.dispatchEvent(new Event('instalar-pronto'))});if('serviceWorker'in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}",
          }}
        />
      </head>
      <body className="min-h-dvh font-sans">
        <Abertura />
        <SonsGlobais />
        {children}
      </body>
    </html>
  );
}
