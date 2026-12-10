import { Cormorant_Garamond } from "next/font/google";

// Serif za naslove (npr. mjeseci u kalendaru). Self-hosted kroz next/font.
export const fontSerif = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["600"],
  display: "swap",
});
