import { useState, type FormEvent } from "react";
import { api } from "../api";
import type { Unit } from "../types";
import { btnMain, clean, inp, useToast } from "../components/ui";

export default function AddFood() {
  const toast = useToast();
  const [name, setName] = useState(""); const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState<Unit>("pz"); const [def, setDef] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = clean(name); const q = Number(qty);
    if (!n) return toast("Inserisci il nome dell'alimento", "err");
    if (!(q > 0) || q > 100000) return toast("Quantità non valida", "err");
    setBusy(true);
    try {
      await api.addIngredient({ name: n, default: def });
      await api.addCart({ name: n, quantity: q, unit, isDefault: def });
      toast("Aggiunto alla lista"); setName(""); setQty("1"); setDef(false);
    } catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="text-2xl font-bold">Carica alimento</h1>
      <label className="block">Nome<input className={inp} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} required /></label>
      <div className="flex gap-3">
        <label className="flex-1">Quantità<input className={inp} type="number" inputMode="decimal" min="0" step="any" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
        <label className="w-28">Unità<select className={inp} value={unit} onChange={(e) => setUnit(e.target.value as Unit)}><option value="g">g</option><option value="pz">pz</option></select></label>
      </div>
      <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-basil" checked={def} onChange={(e) => setDef(e.target.checked)} />Default: ricompare ogni settimana</label>
      <button className={`${btnMain} w-full`} disabled={busy}>{busy ? "Aggiungo…" : "Aggiungi alla lista"}</button>
    </form>
  );
}
