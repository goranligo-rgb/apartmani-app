import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// next/image smije optimizirati slike iz javnog Supabase bucketa "slike"
// (galerije i hero objekata/kalendara). Host iz NEXT_PUBLIC_SUPABASE_URL.
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "*.supabase.co";

const nextConfig: NextConfig = {
  // [DATUM OBJAVE] u pravilima privatnosti/kolačića = trenutak builda (deploya).
  env: {
    DATUM_OBJAVE: new Date().toISOString(),
  },
  // Tekstovi pravila čitaju se s diska (fs) → moraju ući u serverless bundle
  // za ISR revalidaciju na Vercelu.
  outputFileTracingIncludes: {
    "/[locale]/privatnost": ["./pravila/*.md"],
    "/[locale]/kolacici": ["./pravila/*.md"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: supabaseHost,
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
