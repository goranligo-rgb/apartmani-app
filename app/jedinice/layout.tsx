import HtmlShell from "@/components/HtmlShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <HtmlShell lang="hr">{children}</HtmlShell>;
}
