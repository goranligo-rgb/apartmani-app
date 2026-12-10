"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { optimizabilnaSlika } from "@/lib/slike-url";
import type { Mjesto } from "@/lib/naslovne-slike";

type Slika = { id: string; url: string; objekt: string; oznaka: string; w: number | null; h: number | null };

const OBJEKTI = ["Apartments Eva", "Luxury Apartments Marty", "House Art"] as const;

function upozorenja(s: Slika, m: Mjesto) {
  const out: { boja: "crveno" | "narancasto"; tekst: string }[] = [];
  if (m.hero && s.w !== null && s.w < 1600) out.push({ boja: "crveno", tekst: `Uska za hero (${s.w} px)` });
  if (m.vodoravno && s.w !== null && s.h !== null && s.h > s.w) out.push({ boja: "narancasto", tekst: "Uspravna" });
  return out;
}

function Oznaka({ boja, tekst }: { boja: "crveno" | "narancasto"; tekst: string }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] font-bold text-white ${boja === "crveno" ? "bg-red-600" : "bg-orange-500"}`}
    >
      {tekst}
    </span>
  );
}

function Mala({ url, alt, className }: { url: string; alt: string; className: string }) {
  return (
    <span className={`relative block overflow-hidden bg-[#eee6d8] ${className}`}>
      <Image src={url} alt={alt} fill sizes="240px" unoptimized={!optimizabilnaSlika(url)} className="object-cover" />
    </span>
  );
}

function Red({
  m,
  slike,
  pocetno,
  objektId,
  dodajUGaleriju,
}: {
  m: Mjesto;
  slike: Map<string, Slika>;
  pocetno: string[];
  objektId: string | null;
  dodajUGaleriju: (s: Slika) => void;
}) {
  const [ids, setIds] = useState(pocetno.filter((id) => slike.has(id)));
  const [status, setStatus] = useState<{ tip: "ok" | "greska" | "sprema"; tekst: string } | null>(null);
  const [filter, setFilter] = useState<string>(m.objekt ?? "");
  const [poruka, setPoruka] = useState("");

  async function spremi(nova: string[]) {
    const stara = ids;
    setIds(nova);
    setStatus({ tip: "sprema", tekst: "Spremam…" });
    const res = await fetch("/api/admin/naslovne-slike", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kljuc: m.kljuc, ids: nova }),
    });
    if (res.ok) setStatus({ tip: "ok", tekst: "Spremljeno ✓ — vidljivo odmah" });
    else {
      setIds(stara);
      const d = await res.json().catch(() => ({}));
      setStatus({ tip: "greska", tekst: d.error || "Greška pri spremanju" });
    }
  }

  function odaberi(id: string) {
    setPoruka("");
    if (ids.includes(id)) return setPoruka("Ta je slika već na ovom mjestu.");
    if (m.max === 1) return spremi([id]);
    if (ids.length >= m.max) return setPoruka(`Najviše ${m.max} slike — prvo ukloni jednu.`);
    spremi([...ids, id]);
  }

  function pomakni(i: number, smjer: -1 | 1) {
    const j = i + smjer;
    if (j < 0 || j >= ids.length) return;
    const nova = [...ids];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    spremi(nova);
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setStatus({ tip: "sprema", tekst: "Učitavam sliku…" });
    const fd = new FormData();
    fd.append("files", files[0]);
    if (objektId) fd.append("objektId", objektId);
    const res = await fetch("/api/slike/upload", { method: "POST", body: fd });
    if (!res.ok) return setStatus({ tip: "greska", tekst: "Upload nije uspio" });
    const [nova] = (await res.json()) as { id: string; url: string }[];
    // Dimenzije nove slike čitamo u pregledniku.
    const img = new window.Image();
    img.src = nova.url;
    await img.decode().catch(() => {});
    const s: Slika = {
      id: nova.id,
      url: nova.url,
      objekt: m.objekt ?? "",
      oznaka: m.objekt ?? "Bez objekta",
      w: img.naturalWidth || null,
      h: img.naturalHeight || null,
    };
    dodajUGaleriju(s);
    slike.set(s.id, s);
    if (m.max === 1) await spremi([s.id]);
    else if (ids.length < m.max) await spremi([...ids, s.id]);
    else setStatus({ tip: "ok", tekst: "Slika je učitana u galeriju — mjesto je puno, ukloni jednu pa je odaberi." });
  }

  const galerija = useMemo(
    () => [...slike.values()].filter((s) => !filter || (filter === "-" ? !s.objekt : s.objekt === filter)),
    [slike, filter],
  );

  return (
    <section className="rounded-xl border border-[#e7dccb] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[#2e2923]">{m.naziv}</h2>
          <p className="text-sm text-[#7a6f61]">{m.opis}</p>
        </div>
        <div className="text-sm">
          <span className="font-bold text-[#2e2923]">
            {ids.length} / {m.max}
          </span>
          {status && (
            <span
              className={`ml-3 font-bold ${status.tip === "ok" ? "text-green-700" : status.tip === "greska" ? "text-red-700" : "text-[#9b6b12]"}`}
            >
              {status.tekst}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4">
        {ids.length === 0 && (
          <p className="rounded-lg border border-dashed border-[#d8c7aa] px-4 py-6 text-sm text-[#7a6f61]">
            Prazno — stranica koristi dosadašnju (zadanu) sliku.
          </p>
        )}
        {ids.map((id, i) => {
          const s = slike.get(id)!;
          return (
            <figure key={id} className="w-[240px]">
              <Mala url={s.url} alt={s.oznaka} className="h-[150px] w-[240px] rounded-lg" />
              <figcaption className="mt-1.5 space-y-1 text-xs text-[#7a6f61]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span>
                    {s.oznaka}
                    {s.w ? ` · ${s.w}×${s.h}` : ""}
                  </span>
                  {upozorenja(s, m).map((u) => (
                    <Oznaka key={u.tekst} {...u} />
                  ))}
                </div>
                <div className="flex gap-1.5">
                  {m.max > 1 && (
                    <>
                      <button type="button" disabled={i === 0} onClick={() => pomakni(i, -1)} className="rounded border border-[#d9cfbf] px-2 py-0.5 font-bold disabled:opacity-30" aria-label="Pomakni lijevo">
                        ←
                      </button>
                      <button type="button" disabled={i === ids.length - 1} onClick={() => pomakni(i, 1)} className="rounded border border-[#d9cfbf] px-2 py-0.5 font-bold disabled:opacity-30" aria-label="Pomakni desno">
                        →
                      </button>
                    </>
                  )}
                  <button type="button" onClick={() => spremi(ids.filter((x) => x !== id))} className="rounded border border-red-200 px-2 py-0.5 font-bold text-red-700">
                    Ukloni
                  </button>
                </div>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <details className="mt-4 group">
        <summary className="inline-block cursor-pointer rounded-lg bg-[#c79a57] px-4 py-2 text-sm font-bold text-white">
          {ids.length ? "Promijeni / dodaj" : "Odaberi sliku"}
        </summary>

        <div className="mt-4 rounded-lg border border-[#efe6d8] bg-[#fbf8f2] p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {[["", "Sve"], ...OBJEKTI.map((o) => [o, o]), ["-", "Bez objekta"]].map(([v, l]) => (
              <button
                key={l}
                type="button"
                onClick={() => setFilter(v)}
                className={`rounded-full border px-3 py-1 font-bold ${filter === v ? "border-[#2e2923] bg-[#2e2923] text-white" : "border-[#d9cfbf] bg-white"}`}
              >
                {l}
              </button>
            ))}
            <label className="ml-auto cursor-pointer rounded-lg border border-[#c79a57] bg-white px-3 py-1 font-bold text-[#9b6b12]">
              + Učitaj novu sliku ovdje
              <input type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files)} />
            </label>
          </div>
          {poruka && <p className="mt-2 text-sm font-bold text-[#9b6b12]">{poruka}</p>}

          {/* Mreža se crta tek kad se otvori (lazy slike). */}
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
            {galerija.map((s) => {
              const u = upozorenja(s, m);
              const vec = ids.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => odaberi(s.id)}
                  title={`${s.oznaka}${s.w ? ` · ${s.w}×${s.h}` : ""}`}
                  className={`relative text-left ${vec ? "opacity-40" : "hover:opacity-90"}`}
                >
                  <Mala url={s.url} alt={s.oznaka} className="aspect-[4/3] w-full rounded-md" />
                  {u.length > 0 && (
                    <span className="absolute left-1 top-1 flex gap-1">
                      {u.map((x) => (
                        <span key={x.tekst} className={`h-3 w-3 rounded-full ring-2 ring-white ${x.boja === "crveno" ? "bg-red-600" : "bg-orange-500"}`} />
                      ))}
                    </span>
                  )}
                  <span className="mt-0.5 block truncate text-[11px] text-[#7a6f61]">
                    {s.oznaka}
                    {s.w ? ` · ${s.w}` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </details>
    </section>
  );
}

export default function NaslovneSlikeClient({
  mjesta,
  slike,
  odabrano,
  objektIdPoNazivu,
}: {
  mjesta: Mjesto[];
  slike: Slika[];
  odabrano: Record<string, string[]>;
  objektIdPoNazivu: Record<string, string>;
}) {
  const [galerija, setGalerija] = useState(() => new Map(slike.map((s) => [s.id, s])));
  const dodaj = (s: Slika) => setGalerija((g) => new Map([[s.id, s], ...g]));

  const osnovna = mjesta.filter((m) => !m.kljuc.startsWith("slike.kalendar.jedinica."));
  const jedinice = mjesta.filter((m) => m.kljuc.startsWith("slike.kalendar.jedinica."));

  const red = (m: Mjesto) => (
    <Red
      key={m.kljuc}
      m={m}
      slike={galerija}
      pocetno={odabrano[m.kljuc] ?? []}
      objektId={m.objekt ? objektIdPoNazivu[m.objekt] ?? null : null}
      dodajUGaleriju={dodaj}
    />
  );

  return (
    <main className="min-h-screen bg-[#f4efe6] px-4 py-8 text-[#2e2923] md:px-8" style={{ fontFamily: "Calibri, Segoe UI, Arial, sans-serif" }}>
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-bold text-[#9b6b12]">
          ← Admin
        </Link>
        <h1 className="mt-2 text-3xl font-bold">Naslovne slike</h1>
        <p className="mt-2 max-w-3xl text-[#6f665a]">
          Odaberi koja se slika iz galerije prikazuje na kojem mjestu. Promjena se sprema odmah i vidljiva je na stranici bez
          deploya. Prazno mjesto = dosadašnja slika.{" "}
          <span className="inline-flex items-center gap-1 align-middle">
            <Oznaka boja="crveno" tekst="crveno" />
          </span>{" "}
          = uža od 1600 px (loša za hero),{" "}
          <span className="inline-flex items-center gap-1 align-middle">
            <Oznaka boja="narancasto" tekst="narančasto" />
          </span>{" "}
          = uspravna slika u vodoravnom mjestu.
        </p>

        <div className="mt-6 space-y-5">{osnovna.map(red)}</div>

        <h2 className="mt-10 text-2xl font-bold">Kalendar — fotografija jedinice</h2>
        <div className="mt-4 space-y-5">{jedinice.map(red)}</div>
      </div>
    </main>
  );
}
