import { useEffect, useState, type FormEvent } from "react";
import { addToList, api, ensureIngredient, sortLists } from "../api";
import type { ShoppingList, Unit } from "../types";
import { btnMain, clean, Empty, inp, Skeleton, useToast } from "../components/ui";

export default function AddFood() {
  const toast = useToast();
  const [lists, setLists] = useState<ShoppingList[] | null>(null); const [listId, setListId] = useState(0);
  const [name, setName] = useState(""); const [qty, setQty] = useState("1");
  const [unit, setUnit] = useState<Unit>("pz"); const [def, setDef] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { api.lists().then((l) => { const s = sortLists(l); setLists(s); setListId(s[0]?.id ?? 0); }).catch((e) => { toast(e.message, "err"); setLists([]); }); }, [toast]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = clean(name); const q = Number(qty);
    if (!n) return toast("Inserisci il nome dell'alimento", "err");
    if (!Number.isInteger(q) || q < 1 || q > 100000) return toast("Quantità non valida (numero intero)", "err");
    setBusy(true);
    try {
      const ing = await ensureIngredient(n, def);
      await addToList(await api.list(listId), ing, q, unit, def);
      toast("Aggiunto alla lista"); setName(""); setQty("1"); setDef(false);
    } catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
  }
  if (!lists) return <Skeleton />;
  if (lists.length === 0) return <Empty text="Crea prima una lista dalla sezione «Lista della spesa»." />;
  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="text-2xl font-bold">Carica alimento</h1>
      <label className="block">Lista<select className={inp} value={listId} onChange={(e) => setListId(Number(e.target.value))}>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
      <label className="block">Nome<input className={inp} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} required /></label>
      <div className="flex gap-3">
        <label className="flex-1">Quantità<input className={inp} type="number" inputMode="numeric" min="1" step="1" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
        <label className="w-28">Unità<select className={inp} value={unit} onChange={(e) => setUnit(e.target.value as Unit)}><option value="g">g</option><option value="pz">pz</option></select></label>
      </div>
      <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-emerald-600" checked={def} onChange={(e) => setDef(e.target.checked)} />Default: riproposto in ogni lista</label>
      <button className={`${btnMain} w-full`} disabled={busy}>{busy ? "Aggiungo…" : "Aggiungi alla lista"}</button>
    </form>
  );
}
