import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Filter,
  Hash,
  Landmark,
  Loader2,
  Pencil,
  PieChart,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import { api } from "../api";
import type {
  BalanceItem,
  BalanceSummary,
  CashFlowItem,
  CashFlowSummary,
  CategoriaContoEnum,
  CategoriaSpesaEnum,
  ContoEnum,
  CsvUploadResult,
  FinanceEnums,
  PagedResponse,
  TipoMovimentoEnum,
} from "../types";
import { btn, btnMain, btnSoft, Empty, inp, Skeleton, useToast } from "../components/ui";
import {
  CONTO_CAT_META,
  CONTO_LABEL,
  DonutChart,
  eur,
  formatDateIt,
  MonthlyBarsChart,
  MonthlyNumbersList,
  MONTHS_FULL_IT,
  NumbersBreakdown,
  PatrimonioTrendChart,
  PatrimonioTrendNumbers,
  SPESA_META,
  TIPO_META,
  type PieSliceItem,
} from "../components/FinanceCharts";

type SectionTab = "cashflow" | "patrimonio";
type CategoryChartMode = "pie" | "numbers";
type TrendChartMode = "chart" | "numbers";
type CategoryScope = "USCITA" | "ENTRATA" | "ALL";

const DEFAULT_ENUMS: FinanceEnums = {
  conti: ["REVOLUT", "UNICREDIT", "TRADE_REPUBLIC", "POSTE_ITALIANE", "ALTRO"],
  categorieConto: ["LIQUIDITA", "CONTO_DEPOSITO", "CONTO_TITOLI", "OBBLIGAZIONI", "ALTRO"],
  categorieSpesa: [
    "SPESA",
    "RISTORAZIONE",
    "AFFITTO",
    "UTENZE_DOMESTICHE",
    "TRASPORTI",
    "SHOPPING",
    "ABBONAMENTI",
    "DIVERTIMENTO",
    "SALUTE",
    "TECNOLOGIA",
    "SPORT",
    "ISTRUZIONE",
    "BONIFICO",
    "RIMBORSO",
    "ALTRO",
  ],
  tipiMovimento: ["USCITA", "ENTRATA", "TRASFERIMENTO"],
};

const todayIso = () => new Date().toISOString().slice(0, 10);

// ── Reusable Sheet Modal ─────────────────────────────────────────────────────

function ModalSheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 grid animate-[fade_.2s] place-items-end bg-plum/40 backdrop-blur-[2px] sm:place-items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-lg animate-[enter_.25s_ease-out] flex-col gap-4 overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button
            type="button"
            aria-label="Chiudi"
            onClick={onClose}
            className="rounded-xl p-2 hover:bg-plum/5"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Mobile Carousel with 3 Dots (Grid on Desktop) ────────────────────────────

function WidgetCarousel({
  labels,
  slides,
}: {
  labels: [string, string, string];
  slides: [React.ReactNode, React.ReactNode, React.ReactNode];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    setActive(Math.min(2, Math.max(0, idx)));
  };

  const scrollTo = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
    setActive(idx);
  };

  return (
    <div className="space-y-3">
      {/* Mobile swipeable widget cards / Desktop 3-column bento grid */}
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0"
      >
        {slides.map((slide, idx) => (
          <div
            key={labels[idx]}
            className="w-[calc(100vw-2rem)] shrink-0 snap-center md:w-auto md:shrink"
          >
            {slide}
          </div>
        ))}
      </div>

      {/* Mobile 3-dot indicator bar */}
      <div className="flex items-center justify-center gap-2 md:hidden" role="tablist" aria-label="Widget grafici">
        {labels.map((label, idx) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={active === idx}
            aria-label={label}
            onClick={() => scrollTo(idx)}
            className={`h-2.5 rounded-full transition-all duration-300 ${
              active === idx
                ? "w-7 bg-plum"
                : "w-2.5 bg-plum/25 hover:bg-plum/45"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

// ── Inline Chart Switcher Pill Menu ──────────────────────────────────────────

function ModeMenu<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string; icon?: React.ReactNode }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-xl bg-plum/[.06] p-0.5 text-xs font-semibold">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 transition ${
            value === opt.id
              ? "bg-white text-plum shadow-sm"
              : "text-plum/60 hover:text-plum"
          }`}
        >
          {opt.icon}
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ── CSV Upload Modal ─────────────────────────────────────────────────────────

function CsvUploadModal({
  conti,
  onClose,
  onUploaded,
}: {
  conti: ContoEnum[];
  onClose: () => void;
  onUploaded: () => void;
}) {
  const toast = useToast();
  const [conto, setConto] = useState<ContoEnum>("REVOLUT");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CsvUploadResult | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!file) return toast("Seleziona un file CSV prima di procedere", "err");
    if (file.size > 5 * 1024 * 1024) {
      return toast("Il file CSV supera il limite massimo di 5 MB", "err");
    }
    setBusy(true);
    try {
      const res = await api.uploadCashFlowCsv(conto, file);
      setResult(res);
      toast(`Importati ${res.inserted} nuovi movimenti!`);
      onUploaded();
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalSheet title="Importa estratto conto CSV" onClose={onClose}>
      {result ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-basil/40 p-4 text-sm">
            <p className="flex items-center gap-2 font-bold">
              <Sparkles size={18} /> Importazione completata
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white/80 p-2.5">
                <dt className="text-xs text-plum/65">Nuovi inseriti</dt>
                <dd className="text-lg font-extrabold text-emerald-700">{result.inserted}</dd>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5">
                <dt className="text-xs text-plum/65">Duplicati saltati</dt>
                <dd className="text-lg font-extrabold">{result.skippedDuplicates}</dd>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5">
                <dt className="text-xs text-plum/65">Classificati da Gemini</dt>
                <dd className="text-lg font-extrabold">{result.aiClassifiedDescriptions}</dd>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5">
                <dt className="text-xs text-plum/65">Da cache DB</dt>
                <dd className="text-lg font-extrabold">{result.cachedDescriptions}</dd>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5">
                <dt className="text-xs text-plum/65">Righe filtrate</dt>
                <dd className="text-lg font-extrabold">{result.filteredOut}</dd>
              </div>
              <div className="rounded-xl bg-white/80 p-2.5">
                <dt className="text-xs text-plum/65">Saldi aggiornati</dt>
                <dd className="text-lg font-extrabold">{result.balancesUpdated}</dd>
              </div>
            </dl>
          </div>
          <button type="button" onClick={onClose} className={`${btnMain} w-full`}>
            Chiudi e visualizza spese
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold">
            Conto bancario
            <select
              className={`${inp} mt-1`}
              value={conto}
              onChange={(e) => setConto(e.target.value as ContoEnum)}
            >
              {conti.map((c) => (
                <option key={c} value={c}>
                  {CONTO_LABEL[c] ?? c} {c !== "REVOLUT" ? "(in arrivo)" : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-plum/20 bg-plum/[.02] p-6 text-center transition hover:border-plum/40 hover:bg-plum/[.04]">
            <FileSpreadsheet size={32} className="text-plum/60" />
            <span className="text-sm font-semibold">
              {file ? file.name : "Tocca per scegliere il file CSV di Revolut"}
            </span>
            <span className="text-xs text-plum/60">
              I movimenti interni (Risparmi/Accredita EUR) e i duplicati vengono filtrati automaticamente.
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>

          {busy && (
            <div className="flex items-center gap-2 rounded-2xl bg-lemon/60 p-3 text-sm font-semibold">
              <Loader2 size={18} className="animate-spin shrink-0" />
              Gemini sta analizzando e categorizzando le spese…
            </div>
          )}

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={`${btnSoft} flex-1`} disabled={busy}>
              Annulla
            </button>
            <button className={`${btnMain} flex-1`} disabled={busy || !file}>
              <Upload size={18} />
              {busy ? "Elaboro…" : "Carica e classifica"}
            </button>
          </div>
        </form>
      )}
    </ModalSheet>
  );
}

// ── CashFlow Create / Edit Modal ─────────────────────────────────────────────

function CashFlowFormModal({
  enums,
  editing,
  onClose,
  onSaved,
}: {
  enums: FinanceEnums;
  editing: CashFlowItem | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [data, setData] = useState(editing?.data ?? todayIso());
  const [conto, setConto] = useState<ContoEnum>(editing?.conto ?? "REVOLUT");
  const [tipo, setTipo] = useState<TipoMovimentoEnum>(editing?.tipo ?? "USCITA");
  const [esercente, setEsercente] = useState(editing?.esercente ?? "");
  const [importoStr, setImportoStr] = useState(
    editing ? String(Math.abs(editing.importo)) : ""
  );
  const [categoria, setCategoria] = useState<CategoriaSpesaEnum>(
    editing?.macroCategoria ?? "SPESA"
  );
  const [note, setNote] = useState(editing?.note ?? "");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const cleanedName = esercente.trim();
    const rawVal = Number(importoStr.replace(",", "."));
    if (!cleanedName) return toast("Inserisci l'esercente / descrizione", "err");
    if (!Number.isFinite(rawVal) || rawVal <= 0) {
      return toast("Inserisci un importo positivo valido", "err");
    }

    const signedAmount =
      tipo === "USCITA" ? -Math.abs(rawVal) : Math.abs(rawVal);

    setBusy(true);
    try {
      if (editing) {
        await api.updateCashFlow(editing.id, {
          data,
          conto,
          esercente: cleanedName,
          importo: signedAmount,
          categoriaOriginale: categoria,
          macroCategoria: categoria,
          note: note.trim(),
          tipo,
        });
        toast("Movimento aggiornato");
      } else {
        await api.createCashFlow({
          data,
          conto,
          esercente: cleanedName,
          importo: signedAmount,
          categoriaOriginale: categoria,
          macroCategoria: categoria,
          note: note.trim() || null,
          tipo,
        });
        toast("Movimento aggiunto");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalSheet
      title={editing ? "Modifica movimento" : "Nuovo movimento"}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-plum/[.06] p-1">
          {enums.tipiMovimento.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTipo(t)}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                tipo === t
                  ? t === "USCITA"
                    ? "bg-tomato text-plum shadow-sm"
                    : t === "ENTRATA"
                    ? "bg-basil text-plum shadow-sm"
                    : "bg-sky text-plum shadow-sm"
                  : "text-plum/60"
              }`}
            >
              {TIPO_META[t]?.label ?? t}
            </button>
          ))}
        </div>

        <label className="block text-sm font-semibold">
          Descrizione / Esercente
          <input
            className={`${inp} mt-1`}
            value={esercente}
            onChange={(e) => setEsercente(e.target.value)}
            placeholder="Es. Piola da Paola, Lidl, Stipendio…"
            maxLength={128}
            required
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">
            Importo (€)
            <input
              className={`${inp} mt-1`}
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              value={importoStr}
              onChange={(e) => setImportoStr(e.target.value)}
              placeholder="0.00"
              required
            />
          </label>
          <label className="block text-sm font-semibold">
            Data
            <input
              className={`${inp} mt-1`}
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              required
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">
            Categoria
            <select
              className={`${inp} mt-1`}
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as CategoriaSpesaEnum)}
            >
              {enums.categorieSpesa.map((c) => (
                <option key={c} value={c}>
                  {SPESA_META[c]?.label ?? c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Conto
            <select
              className={`${inp} mt-1`}
              value={conto}
              onChange={(e) => setConto(e.target.value as ContoEnum)}
            >
              {enums.conti.map((c) => (
                <option key={c} value={c}>
                  {CONTO_LABEL[c] ?? c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block text-sm font-semibold">
          Note (facoltative)
          <input
            className={`${inp} mt-1`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Es. Cena con amici, bolletta luce…"
            maxLength={128}
          />
        </label>

        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} className={`${btnSoft} flex-1`} disabled={busy}>
            Annulla
          </button>
          <button className={`${btnMain} flex-1`} disabled={busy}>
            {busy ? "Salvo…" : editing ? "Salva modifiche" : "Aggiungi"}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}

// ── Balance Create / Override Modal ──────────────────────────────────────────

function BalanceFormModal({
  enums,
  editing,
  onClose,
  onSaved,
}: {
  enums: FinanceEnums;
  editing: BalanceItem | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [data, setData] = useState(editing?.data ?? todayIso());
  const [conto, setConto] = useState<ContoEnum>(editing?.conto ?? "REVOLUT");
  const [categoria, setCategoria] = useState<CategoriaContoEnum>(
    editing?.categoria ?? "LIQUIDITA"
  );
  const [saldoStr, setSaldoStr] = useState(editing ? String(editing.saldo) : "");
  const [note, setNote] = useState(editing?.note ?? "");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const val = Number(saldoStr.replace(",", "."));
    if (!Number.isFinite(val)) return toast("Inserisci un saldo valido", "err");
    setBusy(true);
    try {
      const payload = {
        data,
        conto,
        categoria,
        saldo: val,
        note: note.trim() || null,
      };
      if (editing) {
        await api.updateBalance(editing.id, payload);
        toast("Snapshot aggiornato");
      } else {
        await api.upsertBalance(payload);
        toast("Snapshot salvato");
      }
      onSaved();
      onClose();
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalSheet
      title={editing ? "Modifica saldo" : "Nuovo snapshot patrimonio"}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">
            Conto
            <select
              className={`${inp} mt-1`}
              value={conto}
              onChange={(e) => setConto(e.target.value as ContoEnum)}
            >
              {enums.conti.map((c) => (
                <option key={c} value={c}>
                  {CONTO_LABEL[c] ?? c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Categoria conto
            <select
              className={`${inp} mt-1`}
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as CategoriaContoEnum)}
            >
              {enums.categorieConto.map((c) => (
                <option key={c} value={c}>
                  {CONTO_CAT_META[c]?.label ?? c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">
            Saldo (€)
            <input
              className={`${inp} mt-1`}
              type="number"
              inputMode="decimal"
              step="0.01"
              value={saldoStr}
              onChange={(e) => setSaldoStr(e.target.value)}
              placeholder="0.00"
              required
            />
          </label>
          <label className="block text-sm font-semibold">
            Data snapshot
            <input
              className={`${inp} mt-1`}
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              required
            />
          </label>
        </div>

        <label className="block text-sm font-semibold">
          Note
          <input
            className={`${inp} mt-1`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Es. Saldo fine mese, ETF VWCE…"
            maxLength={128}
          />
        </label>

        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} className={`${btnSoft} flex-1`} disabled={busy}>
            Annulla
          </button>
          <button className={`${btnMain} flex-1`} disabled={busy}>
            {busy ? "Salvo…" : "Salva saldo"}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}

// ── Calculate Balance Modal ──────────────────────────────────────────────────

function CalculateBalanceModal({
  enums,
  onClose,
  onCalculated,
}: {
  enums: FinanceEnums;
  onClose: () => void;
  onCalculated: () => void;
}) {
  const toast = useToast();
  const [conto, setConto] = useState<ContoEnum>("UNICREDIT");
  const [categoria, setCategoria] = useState<CategoriaContoEnum>("LIQUIDITA");
  const [data, setData] = useState(todayIso());
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = await api.calculateBalance({ conto, categoria, data });
      toast(`Saldo calcolato: ${eur(saved.saldo)}`);
      onCalculated();
      onClose();
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalSheet title="Calcola saldo da CashFlow" onClose={onClose}>
      <p className="text-sm text-plum/70">
        Somma automaticamente tutti i movimenti registrati in CashFlow fino alla data indicata per il conto selezionato.
      </p>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm font-semibold">
          Conto
          <select
            className={`${inp} mt-1`}
            value={conto}
            onChange={(e) => setConto(e.target.value as ContoEnum)}
          >
            {enums.conti.map((c) => (
              <option key={c} value={c}>
                {CONTO_LABEL[c] ?? c}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold">
            Categoria
            <select
              className={`${inp} mt-1`}
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as CategoriaContoEnum)}
            >
              {enums.categorieConto.map((c) => (
                <option key={c} value={c}>
                  {CONTO_CAT_META[c]?.label ?? c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Fino al
            <input
              className={`${inp} mt-1`}
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              required
            />
          </label>
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} className={`${btnSoft} flex-1`} disabled={busy}>
            Annulla
          </button>
          <button className={`${btnMain} flex-1`} disabled={busy}>
            <Calculator size={16} />
            {busy ? "Calcolo…" : "Calcola e salva"}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}

// ── Main Finanze Page ────────────────────────────────────────────────────────

export default function Finanze() {
  const toast = useToast();
  const [section, setSection] = useState<SectionTab>("cashflow");
  const [enums, setEnums] = useState<FinanceEnums>(DEFAULT_ENUMS);

  // CashFlow filters & pagination
  const [anno, setAnno] = useState<number | "">("");
  const [mese, setMese] = useState<number | "">("");
  const [conto, setConto] = useState<ContoEnum | "">("");
  const [tipo, setTipo] = useState<TipoMovimentoEnum | "">("");
  const [categoria, setCategoria] = useState<CategoriaSpesaEnum | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [sortBy, setSortBy] = useState("data");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  // Chart display modes (switchable via menu!)
  const [catChartMode, setCatChartMode] = useState<CategoryChartMode>("pie");
  const [catScope, setCatScope] = useState<CategoryScope>("USCITA");
  const [trendChartMode, setTrendChartMode] = useState<TrendChartMode>("chart");

  // Patrimonio chart modes & filters
  const [patAllocMode, setPatAllocMode] = useState<CategoryChartMode>("pie");
  const [patTrendMode, setPatTrendMode] = useState<TrendChartMode>("chart");
  const [balAnno, setBalAnno] = useState<number | "">("");
  const [balConto, setBalConto] = useState<ContoEnum | "">("");
  const [balCategoria, setBalCategoria] = useState<CategoriaContoEnum | "">("");

  // Data state
  const [cfPage, setCfPage] = useState<PagedResponse<CashFlowItem> | null>(null);
  const [cfSummary, setCfSummary] = useState<CashFlowSummary | null>(null);
  const [cfCatSummary, setCfCatSummary] = useState<CashFlowSummary | null>(null);
  const [cfTrendSummary, setCfTrendSummary] = useState<CashFlowSummary | null>(null);
  const [balList, setBalList] = useState<BalanceItem[] | null>(null);
  const [balSummary, setBalSummary] = useState<BalanceSummary | null>(null);
  const [loadingCf, setLoadingCf] = useState(true);
  const [loadingBal, setLoadingBal] = useState(true);

  // Modals
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [cfFormTarget, setCfFormTarget] = useState<CashFlowItem | "new" | null>(null);
  const [balFormTarget, setBalFormTarget] = useState<BalanceItem | "new" | null>(null);
  const [showCalcModal, setShowCalcModal] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Debounce search text
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Load enums once
  useEffect(() => {
    api.financeEnums().then(setEnums).catch(() => {});
  }, []);

  // Load CashFlow data
  const loadCashFlow = useCallback(async () => {
    setLoadingCf(true);
    try {
      const effectiveCatTipo: TipoMovimentoEnum | "" =
        tipo !== "" ? tipo : catScope === "ALL" ? "" : catScope;

      const [paged, summary, catSum, trendSum] = await Promise.all([
        api.cashFlowList({
          page,
          size: 30,
          anno,
          mese,
          conto,
          tipo,
          categoria,
          q,
          sortBy,
          sortDir,
        }),
        api.cashFlowSummary({ anno, mese, conto, categoria, tipo }),
        api.cashFlowSummary({
          anno,
          mese,
          conto,
          tipo: effectiveCatTipo,
        }),
        // Storico mensile senza il filtro del singolo mese così il grafico storico rimane visibile
        api.cashFlowSummary({ anno, conto, categoria, tipo }),
      ]);
      setCfPage(paged);
      setCfSummary(summary);
      setCfCatSummary(catSum);
      setCfTrendSummary(trendSum);
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setLoadingCf(false);
    }
  }, [anno, mese, conto, tipo, categoria, q, sortBy, sortDir, page, catScope, toast]);

  // Load Patrimonio data
  const loadBalances = useCallback(async () => {
    setLoadingBal(true);
    try {
      const [list, summary] = await Promise.all([
        api.balances({
          anno: balAnno,
          conto: balConto,
          categoria: balCategoria,
          sortBy: "data",
          sortDir: "desc",
        }),
        api.balanceSummary(balAnno),
      ]);
      setBalList(list);
      setBalSummary(summary);
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setLoadingBal(false);
    }
  }, [balAnno, balConto, balCategoria, toast]);

  useEffect(() => {
    loadCashFlow();
  }, [loadCashFlow]);

  useEffect(() => {
    if (section === "patrimonio") {
      loadBalances();
    }
  }, [section, loadBalances]);

  // Available years dynamically inferred from data + current year
  const availableYears = useMemo(() => {
    const yrs = new Set<number>([new Date().getFullYear(), 2026, 2025]);
    cfTrendSummary?.perMese.forEach((m) => yrs.add(m.anno));
    balSummary?.trend.forEach((p) => yrs.add(p.anno));
    return [...yrs].sort((a, b) => b - a);
  }, [cfTrendSummary, balSummary]);

  const categoryPieItems: PieSliceItem[] = useMemo(() => {
    const list = cfCatSummary?.perCategoria ?? [];
    return list.map((c) => ({
      key: c.categoria,
      label: SPESA_META[c.categoria]?.label ?? c.categoria,
      value: c.totale,
      color: SPESA_META[c.categoria]?.color ?? "#90A4AE",
      count: c.count,
    }));
  }, [cfCatSummary]);

  const patrimonioPieItems: PieSliceItem[] = useMemo(() => {
    const list = balSummary?.perCategoria ?? [];
    return list.map((c) => ({
      key: c.categoria,
      label: CONTO_CAT_META[c.categoria]?.label ?? c.categoria,
      value: Math.max(0, c.totale),
      color: CONTO_CAT_META[c.categoria]?.color ?? "#90A4AE",
    }));
  }, [balSummary]);

  const activeFiltersCount = [anno, mese, conto, tipo, categoria, q].filter(
    (v) => v !== ""
  ).length;

  const resetCashFlowFilters = () => {
    setAnno("");
    setMese("");
    setConto("");
    setTipo("");
    setCategoria("");
    setSearchInput("");
    setQ("");
    setPage(1);
  };

  const handleToggleCategory = (catKey: string) => {
    const c = catKey as CategoriaSpesaEnum;
    setCategoria((prev) => (prev === c ? "" : c));
    setPage(1);
  };

  const handleSelectMonthFromChart = (y: number, m: number) => {
    if (anno === y && mese === m) {
      setMese("");
    } else {
      setAnno(y);
      setMese(m);
    }
    setPage(1);
  };

  async function deleteCashFlow(item: CashFlowItem) {
    if (!window.confirm(`Eliminare "${item.esercente}" (${eur(item.importo)})?`)) return;
    try {
      await api.deleteCashFlow(item.id);
      toast("Movimento eliminato");
      loadCashFlow();
    } catch (err) {
      toast((err as Error).message, "err");
    }
  }

  async function deleteBalance(item: BalanceItem) {
    if (!window.confirm(`Eliminare lo snapshot ${CONTO_LABEL[item.conto]} del ${formatDateIt(item.data)}?`)) return;
    try {
      await api.deleteBalance(item.id);
      toast("Snapshot eliminato");
      loadBalances();
    } catch (err) {
      toast((err as Error).message, "err");
    }
  }

  async function handleExportExcel() {
    setExporting(true);
    try {
      const filename = await api.downloadCashFlowExcel({
        anno: section === "patrimonio" ? balAnno : anno,
        mese: section === "patrimonio" ? "" : mese,
        conto: section === "patrimonio" ? balConto : conto,
        tipo: section === "patrimonio" ? "" : tipo,
        categoria: section === "patrimonio" ? "" : categoria,
        q: section === "patrimonio" ? "" : q,
        sortBy,
        sortDir,
      });
      toast(`Esportato ${filename}`);
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setExporting(false);
    }
  }

  const totalPages = cfPage ? Math.max(1, Math.ceil(cfPage.totalElements / cfPage.size)) : 1;

  // ── CashFlow 3 Widget Slides ───────────────────────────────────────────────

  const periodLabel =
    mese && anno
      ? `${MONTHS_FULL_IT[Number(mese) - 1]} ${anno}`
      : anno
      ? `Anno ${anno}`
      : mese
      ? MONTHS_FULL_IT[Number(mese) - 1]
      : "Tutto lo storico";

  const cfWidgetTotals = (
    <section className="flex h-full flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_4px_20px_rgba(58,47,69,.07)]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lemon/70 px-3 py-1 text-xs font-bold">
            <Wallet size={13} /> Riepilogo
          </span>
          <span className="text-xs font-semibold text-plum/60">{periodLabel}</span>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-plum/55">
            Saldo netto
          </p>
          <p
            className={`mt-0.5 text-3xl font-extrabold tabular-nums ${
              (cfSummary?.saldoNetto ?? 0) >= 0 ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {(cfSummary?.saldoNetto ?? 0) >= 0 ? "+" : ""}
            {eur(cfSummary?.saldoNetto ?? 0)}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setTipo((t) => (t === "ENTRATA" ? "" : "ENTRATA"));
              setPage(1);
            }}
            className={`rounded-2xl p-3 text-left transition ${
              tipo === "ENTRATA"
                ? "bg-basil ring-2 ring-emerald-600/40"
                : "bg-basil/45 hover:bg-basil/65"
            }`}
          >
            <div className="flex items-center gap-1 text-xs font-semibold text-emerald-900/75">
              <ArrowDownLeft size={14} /> Entrate
            </div>
            <p className="mt-1 text-base font-extrabold text-emerald-900 tabular-nums">
              {eur(cfSummary?.totaleEntrate ?? 0)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTipo((t) => (t === "USCITA" ? "" : "USCITA"));
              setPage(1);
            }}
            className={`rounded-2xl p-3 text-left transition ${
              tipo === "USCITA"
                ? "bg-tomato ring-2 ring-rose-600/40"
                : "bg-tomato/55 hover:bg-tomato/75"
            }`}
          >
            <div className="flex items-center gap-1 text-xs font-semibold text-rose-950/75">
              <ArrowUpRight size={14} /> Uscite
            </div>
            <p className="mt-1 text-base font-extrabold text-rose-950 tabular-nums">
              {eur(cfSummary?.totaleUscite ?? 0)}
            </p>
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-plum/10 pt-3 text-xs text-plum/65">
        <span className="inline-flex items-center gap-1">
          <ArrowLeftRight size={13} /> Trasferimenti:{" "}
          <b className="text-plum tabular-nums">
            {eur(cfSummary?.totaleTrasferimenti ?? 0)}
          </b>
        </span>
        <span className="font-semibold">{cfSummary?.count ?? 0} mov.</span>
      </div>
    </section>
  );

  const cfWidgetCategories = (
    <section className="flex h-full flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_4px_20px_rgba(58,47,69,.07)]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold">Categorie</h2>
          <ModeMenu
            value={catChartMode}
            onChange={setCatChartMode}
            options={[
              { id: "pie", label: "Torta", icon: <PieChart size={12} /> },
              { id: "numbers", label: "Numeri", icon: <Hash size={12} /> },
            ]}
          />
        </div>

        {tipo === "" && (
          <div className="mt-2 flex gap-1 text-[11px] font-semibold">
            {(
              [
                ["USCITA", "Spese"],
                ["ENTRATA", "Entrate"],
                ["ALL", "Tutto"],
              ] as [CategoryScope, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setCatScope(k)}
                className={`rounded-full px-2.5 py-0.5 transition ${
                  catScope === k
                    ? "bg-plum text-white"
                    : "bg-plum/[.06] text-plum/70 hover:bg-plum/10"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}

        <div className="mt-3">
          {catChartMode === "pie" ? (
            <DonutChart
              items={categoryPieItems}
              selectedKey={categoria || undefined}
              onSelect={handleToggleCategory}
            />
          ) : (
            <NumbersBreakdown
              items={categoryPieItems}
              selectedKey={categoria || undefined}
              onSelect={handleToggleCategory}
            />
          )}
        </div>
      </div>
      <p className="mt-2 text-[11px] text-plum/55">
        Tocca una categoria per filtrare il cash flow
      </p>
    </section>
  );

  const cfWidgetHistory = (
    <section className="flex h-full flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_4px_20px_rgba(58,47,69,.07)]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold">Storico mensile</h2>
          <ModeMenu
            value={trendChartMode}
            onChange={setTrendChartMode}
            options={[
              { id: "chart", label: "Grafico", icon: <BarChart3 size={12} /> },
              { id: "numbers", label: "Numeri", icon: <Hash size={12} /> },
            ]}
          />
        </div>

        <div className="mt-3">
          {trendChartMode === "chart" ? (
            <MonthlyBarsChart
              data={cfTrendSummary?.perMese ?? []}
              onSelectMonth={handleSelectMonthFromChart}
            />
          ) : (
            <MonthlyNumbersList
              data={cfTrendSummary?.perMese ?? []}
              onSelectMonth={handleSelectMonthFromChart}
            />
          )}
        </div>
      </div>
      <p className="mt-2 text-[11px] text-plum/55">
        Tocca un mese per filtrare il periodo
      </p>
    </section>
  );

  // ── Patrimonio 3 Widget Slides ─────────────────────────────────────────────

  const patWidgetTotal = (
    <section className="flex h-full flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_4px_20px_rgba(58,47,69,.07)]">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky/70 px-3 py-1 text-xs font-bold">
          <Landmark size={13} /> Patrimonio totale
        </span>
        <p className="mt-3 text-3xl font-extrabold text-plum tabular-nums">
          {eur(balSummary?.totalePatrimonio ?? 0)}
        </p>

        <div className="mt-4 space-y-1.5">
          {(balSummary?.ultimiSaldiPerConto ?? []).slice(0, 4).map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between rounded-xl bg-plum/[.04] px-3 py-1.5 text-xs"
            >
              <span className="truncate font-semibold">
                {CONTO_LABEL[b.conto] ?? b.conto}{" "}
                <span className="text-plum/55">
                  · {CONTO_CAT_META[b.categoria]?.label ?? b.categoria}
                </span>
              </span>
              <span className="font-extrabold tabular-nums">{eur(b.saldo)}</span>
            </div>
          ))}
          {(balSummary?.ultimiSaldiPerConto.length ?? 0) === 0 && (
            <p className="text-xs text-plum/60">
              Nessun saldo registrato. Carica un CSV Revolut o inserisci uno snapshot.
            </p>
          )}
        </div>
      </div>
    </section>
  );

  const patWidgetAllocation = (
    <section className="flex h-full flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_4px_20px_rgba(58,47,69,.07)]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold">Allocazione conti</h2>
          <ModeMenu
            value={patAllocMode}
            onChange={setPatAllocMode}
            options={[
              { id: "pie", label: "Torta", icon: <PieChart size={12} /> },
              { id: "numbers", label: "Numeri", icon: <Hash size={12} /> },
            ]}
          />
        </div>
        <div className="mt-3">
          {patAllocMode === "pie" ? (
            <DonutChart
              items={patrimonioPieItems}
              selectedKey={balCategoria || undefined}
              onSelect={(k) =>
                setBalCategoria((p) => (p === k ? "" : (k as CategoriaContoEnum)))
              }
            />
          ) : (
            <NumbersBreakdown
              items={patrimonioPieItems}
              selectedKey={balCategoria || undefined}
              onSelect={(k) =>
                setBalCategoria((p) => (p === k ? "" : (k as CategoriaContoEnum)))
              }
            />
          )}
        </div>
      </div>
    </section>
  );

  const patWidgetTrend = (
    <section className="flex h-full flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_4px_20px_rgba(58,47,69,.07)]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold">Andamento storico</h2>
          <ModeMenu
            value={patTrendMode}
            onChange={setPatTrendMode}
            options={[
              { id: "chart", label: "Grafico", icon: <TrendingUp size={12} /> },
              { id: "numbers", label: "Numeri", icon: <Hash size={12} /> },
            ]}
          />
        </div>
        <div className="mt-3">
          {patTrendMode === "chart" ? (
            <PatrimonioTrendChart data={balSummary?.trend ?? []} />
          ) : (
            <PatrimonioTrendNumbers data={balSummary?.trend ?? []} />
          )}
        </div>
      </div>
    </section>
  );

  return (
    <div className="space-y-5">
      {/* Header + Section Switch + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Finanze</h1>
          <p className="text-sm text-plum/65">
            Cash flow, categorie AI e andamento del patrimonio
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportExcel}
            className={`${btn} bg-lemon text-plum hover:brightness-95`}
          >
            {exporting ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />}
            {exporting ? "Esporto…" : "Esporta Excel"}
          </button>
          <button
            type="button"
            onClick={() => setShowCsvModal(true)}
            className={`${btn} bg-sky text-plum hover:brightness-95`}
          >
            <Upload size={17} />
            Importa CSV
          </button>
          {section === "cashflow" ? (
            <button
              type="button"
              onClick={() => setCfFormTarget("new")}
              className={btnMain}
            >
              <Plus size={17} />
              Movimento
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setBalFormTarget("new")}
              className={btnMain}
            >
              <Plus size={17} />
              Saldo
            </button>
          )}
        </div>
      </div>

      {/* Main section tabs: CashFlow | Patrimonio */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white p-1.5 shadow-[0_2px_12px_rgba(58,47,69,.06)] sm:inline-grid sm:w-80">
        <button
          type="button"
          onClick={() => setSection("cashflow")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-bold transition ${
            section === "cashflow"
              ? "bg-basil text-plum shadow-sm"
              : "text-plum/65 hover:bg-plum/[.04]"
          }`}
        >
          <Wallet size={16} />
          CashFlow
        </button>
        <button
          type="button"
          onClick={() => setSection("patrimonio")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-bold transition ${
            section === "patrimonio"
              ? "bg-sky text-plum shadow-sm"
              : "text-plum/65 hover:bg-plum/[.04]"
          }`}
        >
          <Landmark size={16} />
          Patrimonio
        </button>
      </div>

      {section === "cashflow" ? (
        <>
          {/* Period & quick filter bar */}
          <div className="rounded-3xl bg-white p-3.5 shadow-[0_2px_12px_rgba(58,47,69,.06)] space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <select
                aria-label="Filtra per anno"
                className={inp}
                value={anno}
                onChange={(e) => {
                  setAnno(e.target.value ? Number(e.target.value) : "");
                  setPage(1);
                }}
              >
                <option value="">Tutti gli anni</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtra per mese"
                className={inp}
                value={mese}
                onChange={(e) => {
                  setMese(e.target.value ? Number(e.target.value) : "");
                  setPage(1);
                }}
              >
                <option value="">Tutti i mesi</option>
                {MONTHS_FULL_IT.map((mName, idx) => (
                  <option key={mName} value={idx + 1}>
                    {mName}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtra per categoria"
                className={inp}
                value={categoria}
                onChange={(e) => {
                  setCategoria((e.target.value as CategoriaSpesaEnum) || "");
                  setPage(1);
                }}
              >
                <option value="">Tutte le categorie</option>
                {enums.categorieSpesa.map((c) => (
                  <option key={c} value={c}>
                    {SPESA_META[c]?.label ?? c}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowMoreFilters((s) => !s)}
                className={`${btnSoft} justify-between`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Filter size={16} /> Filtri
                </span>
                {activeFiltersCount > 0 && (
                  <span className="rounded-full bg-plum px-2 py-0.5 text-xs text-white">
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {showMoreFilters && (
              <div className="grid grid-cols-1 gap-2 border-t border-plum/10 pt-3 sm:grid-cols-3">
                <select
                  aria-label="Filtra per conto"
                  className={inp}
                  value={conto}
                  onChange={(e) => {
                    setConto((e.target.value as ContoEnum) || "");
                    setPage(1);
                  }}
                >
                  <option value="">Tutti i conti</option>
                  {enums.conti.map((c) => (
                    <option key={c} value={c}>
                      {CONTO_LABEL[c] ?? c}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filtra per tipo"
                  className={inp}
                  value={tipo}
                  onChange={(e) => {
                    setTipo((e.target.value as TipoMovimentoEnum) || "");
                    setPage(1);
                  }}
                >
                  <option value="">Tutti i tipi</option>
                  {enums.tipiMovimento.map((t) => (
                    <option key={t} value={t}>
                      {TIPO_META[t]?.label ?? t}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Ordinamento"
                  className={inp}
                  value={`${sortBy}:${sortDir}`}
                  onChange={(e) => {
                    const [sb, sd] = e.target.value.split(":");
                    setSortBy(sb);
                    setSortDir(sd as "asc" | "desc");
                    setPage(1);
                  }}
                >
                  <option value="data:desc">Data (più recenti)</option>
                  <option value="data:asc">Data (più vecchi)</option>
                  <option value="importoAssoluto:desc">Importo (più alti)</option>
                  <option value="importoAssoluto:asc">Importo (più bassi)</option>
                  <option value="esercente:asc">Esercente (A-Z)</option>
                </select>
              </div>
            )}

            {/* Search bar + reset filters */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-plum/45"
                />
                <input
                  className={`${inp} pl-9`}
                  aria-label="Cerca esercente o nota"
                  placeholder="Cerca esercente o nota (es. Lidl, Piola)…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>

              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={resetCashFlowFilters}
                  className="rounded-xl px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
                >
                  Azzera filtri
                </button>
              )}
            </div>
          </div>

          {/* Top Widget Carousel (Mobile: horizontal snap + 3 dots, Desktop: 3 cards) */}
          <WidgetCarousel
            labels={["Riepilogo spese", "Grafico categorie", "Storico mensile"]}
            slides={[cfWidgetTotals, cfWidgetCategories, cfWidgetHistory]}
          />

          {/* CashFlow Transactions History */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold">Storico CashFlow</h2>
                <span className="rounded-full bg-plum/[.08] px-2.5 py-0.5 text-xs font-bold">
                  {cfPage?.totalElements ?? 0}
                </span>
              </div>

              {categoria && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoria("");
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold text-plum"
                  style={{
                    backgroundColor: SPESA_META[categoria]?.softBg ?? "#eee",
                  }}
                >
                  {SPESA_META[categoria]?.label ?? categoria}
                  <X size={13} />
                </button>
              )}
            </div>

            {loadingCf && !cfPage ? (
              <Skeleton />
            ) : !cfPage || cfPage.data.length === 0 ? (
              <Empty text="Nessun movimento trovato per questi filtri. Importa un CSV Revolut o aggiungi un movimento manuale." />
            ) : (
              <>
                <ul className="stagger space-y-2">
                  {cfPage.data.map((item) => {
                    const catMeta = SPESA_META[item.macroCategoria] ?? SPESA_META.ALTRO;
                    const tipoMeta = TIPO_META[item.tipo];
                    const isExpense = item.tipo === "USCITA";
                    const isIncome = item.tipo === "ENTRATA";

                    return (
                      <li
                        key={item.id}
                        className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_2px_12px_rgba(58,47,69,.06)] transition hover:shadow-md"
                      >
                        <button
                          type="button"
                          title={`Filtra per ${catMeta.label}`}
                          onClick={() => handleToggleCategory(item.macroCategoria)}
                          className="grid size-11 shrink-0 place-items-center rounded-2xl text-xs font-extrabold"
                          style={{
                            backgroundColor: catMeta.softBg,
                            color: catMeta.color,
                          }}
                        >
                          {catMeta.label.slice(0, 2).toUpperCase()}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-bold">{item.esercente}</p>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-plum/65">
                            <span>{formatDateIt(item.data)}</span>
                            <span>·</span>
                            <span
                              className="rounded-md px-1.5 py-0.5 font-semibold"
                              style={{
                                backgroundColor: catMeta.softBg,
                                color: catMeta.color,
                              }}
                            >
                              {catMeta.label}
                            </span>
                            <span className="rounded-md bg-plum/[.06] px-1.5 py-0.5 font-medium">
                              {CONTO_LABEL[item.conto] ?? item.conto}
                            </span>
                            {item.note && (
                              <span className="truncate max-w-[160px] text-plum/55">
                                {item.note}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className={`text-sm font-extrabold tabular-nums ${
                              isExpense
                                ? "text-rose-600"
                                : isIncome
                                ? "text-emerald-700"
                                : "text-plum/75"
                            }`}
                          >
                            {isExpense ? "-" : isIncome ? "+" : ""}
                            {eur(item.importoAssoluto)}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tipoMeta.badgeClass}`}
                          >
                            {tipoMeta.label}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center">
                          <button
                            type="button"
                            aria-label={`Modifica ${item.esercente}`}
                            onClick={() => setCfFormTarget(item)}
                            className="rounded-lg p-1.5 text-plum/60 hover:bg-plum/[.07] hover:text-plum"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Elimina ${item.esercente}`}
                            onClick={() => deleteCashFlow(item)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2 text-sm">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className={btnSoft}
                    >
                      <ChevronLeft size={16} /> Prec
                    </button>
                    <span className="font-semibold text-plum/70">
                      Pagina {page} di {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className={btnSoft}
                    >
                      Succ <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </>
      ) : (
        /* ── PATRIMONIO (BALANCE) SECTION ─────────────────────────────────── */
        <>
          <div className="rounded-3xl bg-white p-3.5 shadow-[0_2px_12px_rgba(58,47,69,.06)]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <select
                aria-label="Anno patrimonio"
                className={inp}
                value={balAnno}
                onChange={(e) => setBalAnno(e.target.value ? Number(e.target.value) : "")}
              >
                <option value="">Tutti gli anni</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                aria-label="Conto patrimonio"
                className={inp}
                value={balConto}
                onChange={(e) => setBalConto((e.target.value as ContoEnum) || "")}
              >
                <option value="">Tutti i conti</option>
                {enums.conti.map((c) => (
                  <option key={c} value={c}>
                    {CONTO_LABEL[c] ?? c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Categoria conto"
                className={inp}
                value={balCategoria}
                onChange={(e) =>
                  setBalCategoria((e.target.value as CategoriaContoEnum) || "")
                }
              >
                <option value="">Tutte le categorie</option>
                {enums.categorieConto.map((c) => (
                  <option key={c} value={c}>
                    {CONTO_CAT_META[c]?.label ?? c}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowCalcModal(true)}
                className={`${btnSoft} justify-center`}
              >
                <Calculator size={16} /> Da CashFlow
              </button>
            </div>
          </div>

          <WidgetCarousel
            labels={["Patrimonio totale", "Allocazione conti", "Andamento storico"]}
            slides={[patWidgetTotal, patWidgetAllocation, patWidgetTrend]}
          />

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                Storico snapshot ({balList?.length ?? 0})
              </h2>
            </div>

            {loadingBal && !balList ? (
              <Skeleton />
            ) : !balList || balList.length === 0 ? (
              <Empty text="Nessuno snapshot salvato. Carica un CSV Revolut o aggiungi un saldo manualmente." />
            ) : (
              <ul className="stagger space-y-2">
                {balList.map((b) => {
                  const meta = CONTO_CAT_META[b.categoria] ?? CONTO_CAT_META.ALTRO;
                  return (
                    <li
                      key={b.id}
                      className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-[0_2px_12px_rgba(58,47,69,.06)]"
                    >
                      <span
                        className="grid size-10 shrink-0 place-items-center rounded-xl text-xs font-extrabold"
                        style={{ backgroundColor: meta.softBg, color: meta.color }}
                      >
                        {meta.label.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold">
                          {CONTO_LABEL[b.conto] ?? b.conto}{" "}
                          <span className="text-xs font-semibold text-plum/60">
                            · {meta.label}
                          </span>
                        </p>
                        <p className="text-xs text-plum/60">
                          {formatDateIt(b.data)}
                          {b.note ? ` · ${b.note}` : ""}
                        </p>
                      </div>
                      <span className="text-base font-extrabold tabular-nums">
                        {eur(b.saldo)}
                      </span>
                      <div className="flex items-center">
                        <button
                          type="button"
                          aria-label="Modifica saldo"
                          onClick={() => setBalFormTarget(b)}
                          className="rounded-lg p-1.5 text-plum/60 hover:bg-plum/[.07] hover:text-plum"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label="Elimina saldo"
                          onClick={() => deleteBalance(b)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      {/* Modals */}
      {showCsvModal && (
        <CsvUploadModal
          conti={enums.conti}
          onClose={() => setShowCsvModal(false)}
          onUploaded={() => {
            loadCashFlow();
            loadBalances();
          }}
        />
      )}

      {cfFormTarget && (
        <CashFlowFormModal
          enums={enums}
          editing={cfFormTarget === "new" ? null : cfFormTarget}
          onClose={() => setCfFormTarget(null)}
          onSaved={loadCashFlow}
        />
      )}

      {balFormTarget && (
        <BalanceFormModal
          enums={enums}
          editing={balFormTarget === "new" ? null : balFormTarget}
          onClose={() => setBalFormTarget(null)}
          onSaved={loadBalances}
        />
      )}

      {showCalcModal && (
        <CalculateBalanceModal
          enums={enums}
          onClose={() => setShowCalcModal(false)}
          onCalculated={loadBalances}
        />
      )}
    </div>
  );
}
