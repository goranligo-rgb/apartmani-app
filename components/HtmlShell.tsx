import { htmlClassName } from "@/lib/fonts";

// <html>/<body> za root layoute segmenata ([locale], admin, placanje,
// jedinice) i app/not-found.tsx. app/layout.tsx ga namjerno NE renderira.
export default function HtmlShell({
  lang,
  children,
}: {
  lang: string;
  children: React.ReactNode;
}) {
  return (
    <html lang={lang} className={htmlClassName}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
