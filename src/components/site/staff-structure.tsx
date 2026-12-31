"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export type StaffMemberItem = {
  id: string;
  slug: string;
  name: string;
  position: string;
  bidang: string | null;
  photo: string | null;
};

type FilterKey = "semua" | "pembina" | "penasihat" | "pengurus" | "badan-lainnya" | "pengcab";

export function StaffStructure({ staff }: { staff: StaffMemberItem[] }) {
  const [active, setActive] = useState<FilterKey>("semua");

  if (staff.length === 0) {
    return <p className="mt-8 text-sm text-white/40">Data pengurus belum tersedia.</p>;
  }

  const pembina = staff.filter((p) => p.bidang === "Badan Pembina");
  const penasehat = staff.filter((p) => p.bidang === "Badan Penasehat");
  const pengcab = staff.filter((p) => p.bidang === "Pengcab Kabupaten/Kota");

  const isCoreGroup = (b?: string | null) =>
    b === "Pimpinan" || b === "Sekretariat" || b === "Keuangan";
  const isBidangChair = (b?: string | null) =>
    (b ?? "").startsWith("Bidang ");
  const isKomisi = (b?: string | null) =>
    (b ?? "").startsWith("Komisi ");

  const pimpinan = staff.filter((p) => isCoreGroup(p.bidang));
  const ketuaBidang = staff.filter((p) => isBidangChair(p.bidang));
  const komisiItems = staff.filter((p) => isKomisi(p.bidang));
  const lainnya = staff.filter(
    (p) =>
      p.bidang !== "Badan Pembina" &&
      p.bidang !== "Badan Penasehat" &&
      p.bidang !== "Pengcab Kabupaten/Kota" &&
      !(p.bidang ?? "").toLowerCase().includes("badan") &&
      !isCoreGroup(p.bidang) &&
      !isBidangChair(p.bidang) &&
      !isKomisi(p.bidang)
  );
  const badanLainnya = staff.filter(
    (p) =>
      (p.bidang ?? "").toLowerCase().includes("badan") &&
      p.bidang !== "Badan Pembina" &&
      p.bidang !== "Badan Penasehat"
  );

  // Kelompokkan komisi berdasarkan bidang komisi sesuai urutan SK
  const komisiGroups: { title: string; items: StaffMemberItem[] }[] = [];
  for (const item of komisiItems) {
    const groupTitle = item.bidang ?? "Komisi";
    let existing = komisiGroups.find((g) => g.title === groupTitle);
    if (!existing) {
      existing = { title: groupTitle, items: [] };
      komisiGroups.push(existing);
    }
    existing.items.push(item);
  }

  const totalProvinsi = pimpinan.length + ketuaBidang.length + komisiItems.length + lainnya.length;

  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: "semua", label: "Semua", count: staff.length },
    ...(pembina.length > 0 ? [{ key: "pembina" as const, label: "Badan Pembina", count: pembina.length }] : []),
    ...(penasehat.length > 0 ? [{ key: "penasihat" as const, label: "Badan Penasihat", count: penasehat.length }] : []),
    ...(totalProvinsi > 0 ? [{ key: "pengurus" as const, label: "Badan Pengurus", count: totalProvinsi }] : []),
    ...(badanLainnya.length > 0 ? [{ key: "badan-lainnya" as const, label: "Badan Lainnya", count: badanLainnya.length }] : []),
    ...(pengcab.length > 0 ? [{ key: "pengcab" as const, label: "Pengcab Kab/Kota", count: pengcab.length }] : []),
  ];

  const renderGrid = (items: StaffMemberItem[], colsClass = "sm:grid-cols-2 lg:grid-cols-3") => (
    <div className={`mt-4 grid gap-3 ${colsClass}`}>
      {items.map((p) => (
        <Link
          key={p.id}
          href={`/profil/pengurus/${p.slug}`}
          className="group flex items-center gap-4 border border-white/10 bg-white/[0.02] p-4.5 transition hover:border-white/25"
        >
          <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-[4px] border border-white/12 bg-ink-3 font-[family-name:var(--font-display)] text-base font-800 text-white/40">
            {p.photo ? (
              <Image src={p.photo} alt={p.name} width={56} height={56} className="h-full w-full object-cover object-top" />
            ) : (
              p.name
                .split(" ")
                .filter(Boolean)
                .slice(-2)
                .map((w) => w[0])
                .join("")
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-[family-name:var(--font-cond)] text-[9.5px] uppercase tracking-[0.14em] text-red leading-snug">
              {p.position}
            </p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-[14.5px] font-700 leading-snug text-white">
              {p.name}
            </p>
            {p.bidang && (
              <p className="mt-0.5 truncate text-[11px] text-white/35">{p.bidang}</p>
            )}
          </div>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-white/20 transition group-hover:text-red" />
        </Link>
      ))}
    </div>
  );

  const renderSectionHeader = (title: string, badge: string) => (
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <h3 className="font-[family-name:var(--font-display)] text-[20px] font-700 uppercase tracking-[0.02em] text-white">
        {title}
      </h3>
      <span className="font-[family-name:var(--font-cond)] text-[10.5px] uppercase tracking-[0.18em] text-white/40">
        {badge}
      </span>
    </div>
  );

  return (
    <div className="mt-8">
      {/* Filter Kategori Interaktif */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter kategori struktur kepengurusan">
        {filters.map((f) => {
          const isSelected = active === f.key;
          return (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActive(f.key)}
              className={`inline-flex items-center gap-2 border px-3.5 py-2 font-[family-name:var(--font-cond)] text-[10.5px] font-600 uppercase tracking-[0.14em] transition ${
                isSelected
                  ? "border-red bg-red text-ink font-700"
                  : "border-white/12 bg-white/[0.02] text-white/60 hover:border-white/30 hover:text-white"
              }`}
            >
              <span>{f.label}</span>
              <span
                className={`text-[9.5px] ${
                  isSelected ? "text-ink/75" : "text-white/35"
                }`}
              >
                ({f.count})
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-10 space-y-14">
        {/* I. Badan Pembina */}
        {(active === "semua" || active === "pembina") && pembina.length > 0 && (
          <div>
            {renderSectionHeader("Badan Pembina", `${pembina.length} Unsur`)}
            {renderGrid(pembina)}
          </div>
        )}

        {/* II. Badan Penasehat */}
        {(active === "semua" || active === "penasihat") && penasehat.length > 0 && (
          <div>
            {renderSectionHeader("Badan Penasehat", `${penasehat.length} Anggota`)}
            {renderGrid(penasehat)}
          </div>
        )}

        {/* III. Pengurus Provinsi */}
        {(active === "semua" || active === "pengurus") && totalProvinsi > 0 && (
          <div>
            {renderSectionHeader("Pengurus Provinsi", `${totalProvinsi} Posisi`)}

            <div className="mt-6 space-y-10">
              {pimpinan.length > 0 && (
                <div>
                  <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-white/55">
                    Pimpinan, Sekretariat &amp; Keuangan
                  </p>
                  {renderGrid(pimpinan, "sm:grid-cols-2")}
                </div>
              )}

              {ketuaBidang.length > 0 && (
                <div>
                  <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-white/55">
                    Ketua Bidang
                  </p>
                  {renderGrid(ketuaBidang, "sm:grid-cols-2 lg:grid-cols-4")}
                </div>
              )}

              {komisiGroups.map((group) => (
                <div key={group.title}>
                  <div className="flex items-center justify-between">
                    <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-white/55">
                      {group.title}
                    </p>
                    <span className="font-[family-name:var(--font-cond)] text-[10px] uppercase tracking-[0.14em] text-white/30">
                      {group.items.length} Posisi
                    </span>
                  </div>
                  {renderGrid(group.items)}
                </div>
              ))}

              {lainnya.length > 0 && (
                <div>
                  <p className="font-[family-name:var(--font-cond)] text-[11px] font-700 uppercase tracking-[0.18em] text-white/55">
                    Pengurus Lainnya
                  </p>
                  {renderGrid(lainnya)}
                </div>
              )}
            </div>
          </div>
        )}

        {(active === "semua" || active === "badan-lainnya") && badanLainnya.length > 0 && (
          <div>
            {renderSectionHeader("Badan Pengurus Lainnya", `${badanLainnya.length} Badan`)}
            {renderGrid(badanLainnya)}
          </div>
        )}

        {/* IV. Pengurus 8 Kota / Kabupaten */}
        {(active === "semua" || active === "pengcab") && (
          <div>
            {renderSectionHeader("Pengurus 8 Kota / Kabupaten", `${pengcab.length} Pengcab`)}
            {pengcab.length > 0 ? (
              renderGrid(pengcab, "sm:grid-cols-2 lg:grid-cols-4")
            ) : (
              <p className="mt-4 text-sm text-white/40">Data pengurus 8 kota/kabupaten belum tersedia.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
