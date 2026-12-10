import HtmlShell from "@/components/HtmlShell";

// Globalni 404 za nepoznate URL-ove. Root layout (app/layout.tsx) samo
// prosljeđuje children, pa <html>/<body> moraju biti ovdje.
export default function NotFound() {
  return (
    <HtmlShell lang="hr">
      <main
        className="mx-auto max-w-xl px-6 py-20 text-center text-[#2e2923]"
        style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}
      >
        <h1 className="text-3xl font-bold">404</h1>
        <p className="mt-4">Stranica nije pronađena.</p>
        <a href="/" className="mt-6 inline-block font-bold text-[#9b6b12]">
          Malinska Stay →
        </a>
      </main>
    </HtmlShell>
  );
}
