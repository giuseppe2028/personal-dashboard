import { useEffect, useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { api } from "../api";
import type { Ingredient, Meal, MealIngredient, Unit } from "../types";
import { btnMain, btnSoft, clean, inp, useToast } from "./ui";

type Draft = Omit<Meal, "id">;
export default function RecipeForm({ initial, label, onSubmit }: { initial?: Draft; label: string; onSubmit: (d: Draft) => Promise<void> }) {
  const toast = useToast();
  const [name, setName] = useState(initial?.name ?? ""); const [description, setDescription] = useState(initial?.description ?? "");
  const [rows, setRows] = useState<MealIngredient[]>(initial?.ingredients ?? []); const [known, setKnown] = useState<Ingredient[]>([]); const [busy, setBusy] = useState(false);
  useEffect(() => { api.ingredients().then(setKnown).catch(() => {}); }, []);
  const set = (i: number, p: Partial<MealIngredient>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...p } : x)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = clean(name); if (!n) return toast("Inserisci il nome della ricetta", "err");
    const ingredients = rows.filter((r) => clean(r.name)).map((r) => ({ ...r, name: clean(r.name), quantity: Math.max(0, Number(r.quantity) || 0),
      ingredientId: known.find((k) => k.name.toLowerCase() === clean(r.name).toLowerCase())?.id ?? r.ingredientId }));
    setBusy(true);
    try { await onSubmit({ name: n, description: clean(description, 5000), ingredients }); } catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block">Nome ricetta<input className={inp} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} required /></label>
      <label className="block">Descrizione (facoltativa)<textarea className={inp} rows={4} maxLength={5000} value={description ?? ""} onChange={(e) => setDescription(e.target.value)} /></label>
      <fieldset className="space-y-2"><legend className="mb-1">Ingredienti (facoltativi)</legend>
        <datalist id="known">{known.map((k) => <option key={k.id} value={k.name} />)}</datalist>
        {rows.map((r, i) => (
          <div key={i} className="flex gap-2">
            <input className={inp} list="known" aria-label="Ingrediente" placeholder="Ingrediente" value={r.name} maxLength={100} onChange={(e) => set(i, { name: e.target.value })} />
            <input className={`${inp} w-20`} aria-label="Quantità" type="number" min="0" step="any" value={r.quantity} onChange={(e) => set(i, { quantity: Number(e.target.value) })} />
            <select className={`${inp} w-20`} aria-label="Unità" value={r.unit} onChange={(e) => set(i, { unit: e.target.value as Unit })}><option value="g">g</option><option value="pz">pz</option></select>
            <button type="button" aria-label="Rimuovi ingrediente" onClick={() => setRows((x) => x.filter((_, k) => k !== i))} className="rounded-lg p-2 hover:bg-plum/[.07]"><X size={18} /></button>
          </div>
        ))}
        <button type="button" className={btnSoft} onClick={() => setRows((r) => [...r, { name: "", quantity: 1, unit: "g" }])}><Plus size={18} />Aggiungi ingrediente</button>
      </fieldset>
      <button className={`${btnMain} w-full`} disabled={busy}>{busy ? "Salvo…" : label}</button>
    </form>
  );
}
