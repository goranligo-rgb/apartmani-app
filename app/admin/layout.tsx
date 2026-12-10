import HtmlShell from "@/components/HtmlShell";

// Ovaj segment je dosad bio dinamički samo zato što je root layout čitao
// headers(). Neke stranice nemaju vlastiti force-dynamic, pa ga držimo ovdje
// da se ništa ne prerenderira u buildu sa zastarjelim podacima.
export const dynamic = "force-dynamic";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <HtmlShell lang="hr">{children}</HtmlShell>;
}
