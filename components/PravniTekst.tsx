import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "@/i18n/navigation";

// Pravni tekst (Markdown iz pravila/*.md) → React elementi preko react-markdown
// + remark-gfm (tablice). Bez dangerouslySetInnerHTML; sirovi HTML u tekstu se
// ne izvršava (react-markdown ga po defaultu ignorira).
// Interni linkovi ("/privatnost") idu kroz next-intl Link → isti jezik
// (/en/privatnost …; hr bez prefiksa).
const komponente: Components = {
  h1: ({ children }) => (
    <h1 className="mt-8 text-4xl font-bold text-[#2e2923]">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="mt-10 text-2xl font-bold text-[#2e2923]">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-8 text-xl font-bold text-[#2e2923]">{children}</h3>
  ),
  // whitespace-pre-line: retci kontakta (E-mail / Telefon) ostaju u svom retku
  p: ({ children }) => <p className="mt-4 whitespace-pre-line">{children}</p>,
  ul: ({ children }) => <ul className="mt-4 list-disc space-y-2 pl-6">{children}</ul>,
  strong: ({ children }) => (
    <strong className="font-bold text-[#2e2923]">{children}</strong>
  ),
  table: ({ children }) => (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full border-collapse text-left text-base">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-[#ded4c3] bg-[#ebe2d2] px-3 py-2 font-bold text-[#2e2923]">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border border-[#ded4c3] bg-white/60 px-3 py-2 align-top">{children}</td>
  ),
  a: ({ href, children }) => {
    const klasa = "font-bold text-[#9b6b12] underline";
    if (href?.startsWith("/")) {
      return (
        <Link href={href} className={klasa}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} className={klasa} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  },
};

export default function PravniTekst({ markdown }: { markdown: string }) {
  return (
    <div className="text-lg leading-relaxed text-[#4f473d]">
      <Markdown remarkPlugins={[remarkGfm]} components={komponente}>
        {markdown}
      </Markdown>
    </div>
  );
}
