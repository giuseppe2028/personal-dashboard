import { useState } from "react";
import type {
  BalanceTrendPoint,
  CategoriaContoEnum,
  CategoriaSpesaEnum,
  ContoEnum,
  MonthlyCashFlow,
  TipoMovimentoEnum,
} from "../types";

// ── Labels & Colors ──────────────────────────────────────────────────────────

export const MONTHS_IT = [
  "Gen",
  "Feb",
  "Mar",
  "Apr",
  "Mag",
  "Giu",
  "Lug",
  "Ago",
  "Set",
  "Ott",
  "Nov",
  "Dic",
];

export const MONTHS_FULL_IT = [
  "Gennaio",
  "Febbraio",
  "Marzo",
  "Aprile",
  "Maggio",
  "Giugno",
  "Luglio",
  "Agosto",
  "Settembre",
  "Ottobre",
  "Novembre",
  "Dicembre",
];

export const SPESA_META: Record<
  CategoriaSpesaEnum,
  { label: string; color: string; softBg: string }
> = {
  AFFITTO: { label: "Affitto", color: "#5C6BC0", softBg: "#E8EAF6" },
  UTENZE_DOMESTICHE: { label: "Utenze", color: "#26A69A", softBg: "#E0F2F1" },
  ABBONAMENTI: { label: "Abbonamenti", color: "#7E57C2", softBg: "#EDE7F6" },
  DIVERTIMENTO: { label: "Divertimento", color: "#EC407A", softBg: "#FCE4EC" },
  SPESA: { label: "Spesa", color: "#66BB6A", softBg: "#E8F5E9" },
  SHOPPING: { label: "Shopping", color: "#FFA726", softBg: "#FFF3E0" },
  BONIFICO: { label: "Bonifico", color: "#42A5F5", softBg: "#E3F2FD" },
  RIMBORSO: { label: "Rimborso", color: "#26C6DA", softBg: "#E0F7FA" },
  RISTORAZIONE: { label: "Ristorazione", color: "#EF5350", softBg: "#FFEBEE" },
  TRASPORTI: { label: "Trasporti", color: "#FF7043", softBg: "#FBE9E7" },
  SALUTE: { label: "Salute", color: "#9CCC65", softBg: "#F1F8E9" },
  TECNOLOGIA: { label: "Tecnologia", color: "#5C7AEA", softBg: "#E8EEFD" },
  SPORT: { label: "Sport", color: "#AB47BC", softBg: "#F3E5F5" },
  ISTRUZIONE: { label: "Istruzione", color: "#FFCA28", softBg: "#FFF8E1" },
  ALTRO: { label: "Altro", color: "#90A4AE", softBg: "#ECEFF1" },
};

export const CONTO_CAT_META: Record<
  CategoriaContoEnum,
  { label: string; color: string; softBg: string }
> = {
  LIQUIDITA: { label: "Liquidità", color: "#4CAF7D", softBg: "#E6F6EE" },
  CONTO_TITOLI: { label: "Conto Titoli", color: "#5C7AEA", softBg: "#E8EEFD" },
  OBBLIGAZIONI: { label: "Obbligazioni", color: "#FFA726", softBg: "#FFF3E0" },
  CONTO_DEPOSITO: { label: "Conto Deposito", color: "#26A69A", softBg: "#E0F2F1" },
  ALTRO: { label: "Altro", color: "#90A4AE", softBg: "#ECEFF1" },
};

export const CONTO_LABEL: Record<ContoEnum, string> = {
  REVOLUT: "Revolut",
  UNICREDIT: "UniCredit",
  TRADE_REPUBLIC: "Trade Republic",
  POSTE_ITALIANE: "Poste Italiane",
  ALTRO: "Altro",
};

export const TIPO_META: Record<
  TipoMovimentoEnum,
  { label: string; badgeClass: string; sign: string }
> = {
  ENTRATA: {
    label: "Entrata",
    badgeClass: "bg-emerald-100 text-emerald-800",
    sign: "+",
  },
  USCITA: {
    label: "Uscita",
    badgeClass: "bg-rose-100 text-rose-800",
    sign: "-",
  },
  TRASFERIMENTO: {
    label: "Trasferimento",
    badgeClass: "bg-sky/70 text-plum",
    sign: "",
  },
};

export function eur(value: number): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function eurCompact(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(1).replace(".", ",")}k €`;
  }
  return `${Math.round(value)} €`;
}

export function formatDateIt(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${String(d).padStart(2, "0")} ${MONTHS_IT[m - 1] ?? m} ${y}`;
}

// ── Donut / Pie Chart (SVG) ──────────────────────────────────────────────────

export interface PieSliceItem {
  key: string;
  label: string;
  value: number;
  color: string;
  count?: number;
}

export function DonutChart({
  items,
  selectedKey,
  onSelect,
  emptyText = "Nessun dato per il periodo selezionato",
}: {
  items: PieSliceItem[];
  selectedKey?: string;
  onSelect?: (key: string) => void;
  emptyText?: string;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const nonZero = items.filter((i) => i.value > 0);
  const total = nonZero.reduce((acc, i) => acc + i.value, 0);

  if (nonZero.length === 0 || total <= 0) {
    return (
      <p className="py-8 text-center text-sm text-plum/60">{emptyText}</p>
    );
  }

  const activeKey = hoveredKey ?? selectedKey ?? null;
  const activeItem = activeKey
    ? nonZero.find((i) => i.key === activeKey) ?? null
    : null;

  const size = 180;
  const stroke = 28;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative shrink-0">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label="Grafico a torta per categorie"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#eef1ec"
            strokeWidth={stroke}
          />
          {nonZero.map((item) => {
            const frac = item.value / total;
            const len = Math.max(frac * circumference, 2);
            const dashArray = `${Math.max(len - 2, 1)} ${circumference}`;
            const dashOffset = -offset;
            offset += len;
            const isDimmed = activeKey !== null && activeKey !== item.key;
            const isSelected = selectedKey === item.key;

            return (
              <circle
                key={item.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={isSelected || hoveredKey === item.key ? stroke + 4 : stroke}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                className="cursor-pointer transition-all duration-200"
                style={{ opacity: isDimmed ? 0.35 : 1 }}
                onMouseEnter={() => setHoveredKey(item.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={() => onSelect?.(item.key)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="truncate text-[11px] font-semibold text-plum/60 max-w-[100px]">
            {activeItem ? activeItem.label : "Totale"}
          </span>
          <span className="text-base font-extrabold text-plum">
            {eur(activeItem ? activeItem.value : total)}
          </span>
          {activeItem && (
            <span className="text-[11px] font-bold text-plum/60">
              {((activeItem.value / total) * 100).toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      <ul className="w-full max-h-48 space-y-1.5 overflow-y-auto pr-1 text-sm">
        {nonZero.map((item) => {
          const pct = (item.value / total) * 100;
          const isSelected = selectedKey === item.key;
          return (
            <li key={item.key}>
              <button
                type="button"
                onMouseEnter={() => setHoveredKey(item.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onClick={() => onSelect?.(item.key)}
                className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left transition ${
                  isSelected
                    ? "bg-plum/10 ring-1 ring-plum/25"
                    : "hover:bg-plum/[.04]"
                }`}
              >
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="flex-1 truncate font-semibold">
                  {item.label}
                </span>
                <span className="text-xs text-plum/60">
                  {pct.toFixed(0)}%
                </span>
                <span className="font-bold tabular-nums">{eur(item.value)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ── Numbers / Bars Breakdown ─────────────────────────────────────────────────

export function NumbersBreakdown({
  items,
  selectedKey,
  onSelect,
  emptyText = "Nessun dato per il periodo selezionato",
}: {
  items: PieSliceItem[];
  selectedKey?: string;
  onSelect?: (key: string) => void;
  emptyText?: string;
}) {
  const nonZero = items.filter((i) => i.value > 0);
  const total = nonZero.reduce((acc, i) => acc + i.value, 0);

  if (nonZero.length === 0 || total <= 0) {
    return (
      <p className="py-8 text-center text-sm text-plum/60">{emptyText}</p>
    );
  }

  return (
    <ul className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
      {nonZero.map((item) => {
        const pct = (item.value / total) * 100;
        const isSelected = selectedKey === item.key;
        return (
          <li key={item.key}>
            <button
              type="button"
              onClick={() => onSelect?.(item.key)}
              className={`block w-full rounded-2xl p-2.5 text-left transition ${
                isSelected
                  ? "bg-plum/10 ring-1 ring-plum/25"
                  : "bg-plum/[.03] hover:bg-plum/[.06]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 font-semibold truncate">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{item.label}</span>
                  {item.count !== undefined && (
                    <span className="rounded-full bg-white px-1.5 py-0.5 text-[11px] font-medium text-plum/60">
                      {item.count}
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-extrabold tabular-nums">
                  {eur(item.value)}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-plum/10">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(pct, 2)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
                <span className="w-10 text-right text-xs font-semibold text-plum/60 tabular-nums">
                  {pct.toFixed(1)}%
                </span>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// ── Monthly CashFlow Grouped Bar Chart ───────────────────────────────────────

export function MonthlyBarsChart({
  data,
  onSelectMonth,
}: {
  data: MonthlyCashFlow[];
  onSelectMonth?: (anno: number, mese: number) => void;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-plum/60">
        Nessuno storico mensile disponibile
      </p>
    );
  }

  const visible = data.slice(-12);
  const maxVal = Math.max(
    1,
    ...visible.flatMap((d) => [d.entrate, d.uscite])
  );
  const active = activeIdx !== null ? visible[activeIdx] : visible[visible.length - 1];

  return (
    <div className="space-y-3">
      {active && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-plum/[.04] px-3 py-2 text-xs">
          <span className="font-bold">
            {MONTHS_FULL_IT[active.mese - 1]} {active.anno}
          </span>
          <div className="flex items-center gap-3 tabular-nums">
            <span className="font-semibold text-emerald-700">
              +{eur(active.entrate)}
            </span>
            <span className="font-semibold text-rose-600">
              -{eur(active.uscite)}
            </span>
            <span
              className={`font-extrabold ${
                active.netto >= 0 ? "text-emerald-800" : "text-rose-700"
              }`}
            >
              Netto {eur(active.netto)}
            </span>
          </div>
        </div>
      )}

      <div className="flex h-40 items-end gap-2 pt-3">
        {visible.map((m, idx) => {
          const inH = Math.max((m.entrate / maxVal) * 100, m.entrate > 0 ? 4 : 0);
          const outH = Math.max((m.uscite / maxVal) * 100, m.uscite > 0 ? 4 : 0);
          const isSelected = activeIdx === idx;
          return (
            <button
              key={`${m.anno}-${m.mese}`}
              type="button"
              onMouseEnter={() => setActiveIdx(idx)}
              onFocus={() => setActiveIdx(idx)}
              onClick={() => {
                setActiveIdx(idx);
                onSelectMonth?.(m.anno, m.mese);
              }}
              className={`group flex h-full flex-1 flex-col items-center justify-end gap-1 rounded-xl px-0.5 py-1 transition ${
                isSelected ? "bg-plum/[.06]" : "hover:bg-plum/[.04]"
              }`}
            >
              <div className="flex h-full w-full items-end justify-center gap-1">
                <div
                  className="w-2.5 max-w-[14px] flex-1 rounded-t-md bg-emerald-500/85 transition-all duration-300"
                  style={{ height: `${inH}%` }}
                  title={`Entrate: ${eur(m.entrate)}`}
                />
                <div
                  className="w-2.5 max-w-[14px] flex-1 rounded-t-md bg-rose-400 transition-all duration-300"
                  style={{ height: `${outH}%` }}
                  title={`Uscite: ${eur(m.uscite)}`}
                />
              </div>
              <span className="text-[10px] font-semibold text-plum/65">
                {MONTHS_IT[m.mese - 1]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-4 text-xs text-plum/70">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-emerald-500/85" />
          Entrate
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-rose-400" />
          Uscite
        </span>
      </div>
    </div>
  );
}

// ── Monthly CashFlow Numbers Table ───────────────────────────────────────────

export function MonthlyNumbersList({
  data,
  onSelectMonth,
}: {
  data: MonthlyCashFlow[];
  onSelectMonth?: (anno: number, mese: number) => void;
}) {
  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-plum/60">
        Nessuno storico mensile disponibile
      </p>
    );
  }

  const reversed = [...data].reverse();

  return (
    <div className="max-h-56 overflow-y-auto pr-1">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-white text-plum/60">
          <tr>
            <th className="pb-2 font-semibold">Mese</th>
            <th className="pb-2 text-right font-semibold">Entrate</th>
            <th className="pb-2 text-right font-semibold">Uscite</th>
            <th className="pb-2 text-right font-semibold">Netto</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-plum/5 tabular-nums">
          {reversed.map((m) => (
            <tr
              key={`${m.anno}-${m.mese}`}
              onClick={() => onSelectMonth?.(m.anno, m.mese)}
              className="cursor-pointer transition hover:bg-plum/[.04]"
            >
              <td className="py-2 font-semibold">
                {MONTHS_IT[m.mese - 1]} {m.anno}
              </td>
              <td className="py-2 text-right font-medium text-emerald-700">
                +{eur(m.entrate)}
              </td>
              <td className="py-2 text-right font-medium text-rose-600">
                -{eur(m.uscite)}
              </td>
              <td
                className={`py-2 text-right font-extrabold ${
                  m.netto >= 0 ? "text-emerald-800" : "text-rose-700"
                }`}
              >
                {m.netto >= 0 ? "+" : ""}
                {eur(m.netto)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Patrimonio Trend Area Chart (SVG) ────────────────────────────────────────

export function PatrimonioTrendChart({ data }: { data: BalanceTrendPoint[] }) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-plum/60">
        Nessuno storico patrimonio disponibile
      </p>
    );
  }

  const visible = data.slice(-12);
  const vals = visible.map((d) => d.totale);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const range = Math.max(maxVal - minVal, 1);

  const w = 320;
  const h = 130;
  const padX = 18;
  const padY = 16;

  const pts = visible.map((d, i) => {
    const x =
      visible.length === 1
        ? w / 2
        : padX + (i / (visible.length - 1)) * (w - padX * 2);
    const y = h - padY - ((d.totale - minVal) / range) * (h - padY * 2);
    return { x, y, d };
  });

  const linePath = pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h} L ${pts[0].x.toFixed(1)} ${h} Z`;
  const active = activeIdx !== null ? visible[activeIdx] : visible[visible.length - 1];

  return (
    <div className="space-y-2">
      {active && (
        <div className="flex items-center justify-between rounded-2xl bg-plum/[.04] px-3 py-2 text-xs">
          <span className="font-bold">
            {MONTHS_FULL_IT[active.mese - 1]} {active.anno}
          </span>
          <span className="text-sm font-extrabold text-plum tabular-nums">
            {eur(active.totale)}
          </span>
        </div>
      )}

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-36 w-full overflow-visible"
        role="img"
        aria-label="Andamento patrimonio mensile"
      >
        <defs>
          <linearGradient id="patrimonioGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5C7AEA" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#5C7AEA" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {visible.length > 1 && <path d={areaPath} fill="url(#patrimonioGrad)" />}
        {visible.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#5C7AEA"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {pts.map((p, idx) => (
          <g key={`${p.d.anno}-${p.d.mese}`}>
            <circle
              cx={p.x}
              cy={p.y}
              r={activeIdx === idx ? 6 : 4}
              fill="#5C7AEA"
              stroke="#fff"
              strokeWidth="2"
              className="cursor-pointer transition-all"
              onMouseEnter={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
            />
          </g>
        ))}
      </svg>

      <div className="flex justify-between px-2 text-[10px] font-semibold text-plum/60">
        {visible.map((m) => (
          <span key={`${m.anno}-${m.mese}`}>{MONTHS_IT[m.mese - 1]}</span>
        ))}
      </div>
    </div>
  );
}

export function PatrimonioTrendNumbers({ data }: { data: BalanceTrendPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-plum/60">
        Nessuno storico patrimonio disponibile
      </p>
    );
  }

  const reversed = [...data].reverse();
  return (
    <div className="max-h-56 overflow-y-auto pr-1">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-white text-plum/60">
          <tr>
            <th className="pb-2 font-semibold">Periodo</th>
            <th className="pb-2 text-right font-semibold">Patrimonio</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-plum/5 tabular-nums">
          {reversed.map((p) => (
            <tr key={`${p.anno}-${p.mese}`}>
              <td className="py-2 font-semibold">
                {MONTHS_FULL_IT[p.mese - 1]} {p.anno}
              </td>
              <td className="py-2 text-right font-extrabold text-plum">
                {eur(p.totale)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
