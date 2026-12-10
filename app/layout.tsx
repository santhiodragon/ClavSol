import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { Abertura } from "@/components/Abertura";
import "./globals.css";

// Fonte Geist hospedada junto com o app (não depende do Google Fonts)
export const metadata: Metadata = {
  title: "Tá Livre? — o melhor amigo do músico",
  description:
    "Organize sua agenda de shows e ache músicos livres na sua região em segundos.",
  applicationName: "Tá Livre?",
  appleWebApp: { capable: true, title: "Tá Livre?", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0f0d0b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* A abertura toca toda vez que o site é aberto. Só pula se ela tocou
            há menos de 1 minuto (ex.: a volta do login com o Google), para
            não aparecer duas vezes seguidas. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var v=+localStorage.getItem('abertura-em');if(v&&Date.now()-v<60000)document.documentElement.classList.add('sem-abertura')}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-dvh font-sans">
        <Abertura />
        {children}
      </body>
    </html>
  );
}
