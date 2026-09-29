import { useEffect, useState, type FormEvent } from "react";
import { Check, Pencil, Repeat, Trash2, Undo2 } from "lucide-react";
import { api } from "../api";
import type { Shopping, Unit } from "../types";
import { btnMain, btnSoft, clean, Empty, inp, Skeleton, useToast } from "../components/ui";

export default function ShoppingList() {
  const toast = useToast();
  const [items, setItems] = useState<Shopping[] | null>(null);
  const [edit, setEdit] = useState<Shopping | null>(null);
  const load = () => api.cart().then(setItems).catch((e) => { toast(e.message, "err"); setItems([]); });
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  async function toggle(i: Shopping) {
    setItems((p) => p!.map((x) => (x.id === i.id ? { ...x, checked: !x.checked } : x)));
    try { await api.updateCart(i.id, { checked: !i.checked }); } catch (e) { toast((e as Error).message, "err"); load(); }
  }
  async function remove(i: Shopping) {
    if (!window.confirm(`Eliminare "${i.name}" dalla lista?`)) return;
    try { await api.deleteCart(i.id); setItems((p) => p!.filter((x) => x.id !== i.id)); toast("Eliminato"); } catch (e) { toast((e as Error).message, "err"); }
  }
  async function save(e: FormEvent) {
    e.preventDefault(); if (!edit) return;
    const name = clean(edit.name); if (!name) return toast("Nome obbligatorio", "err");
    try {
      const u = await api.updateCart(edit.id, { name, quantity: edit.quantity, unit: edit.unit, isDefault: edit.isDefault });
      setItems((p) => p!.map((x) => (x.id === edit.id ? { ...x, ...edit, name, ...u } : x))); setEdit(null); toast("Modifiche salvate");
    } catch (err) { toast((err as Error).message, "err"); }
  }

  if (!items) return <Skeleton />;
  const todo = items.filter((i) => !i.checked), done = items.filter((i) => i.checked);
  const row = (i: Shopping) => (
    <li key={i.id} className={`flex items-center gap-2 rounded-2xl bg-white p-2 shadow-[0_2px_12px_rgba(58,47,69,.06)] ${i.checked ? "opacity-60" : ""}`}>
      <button onClick={() => toggle(i)} aria-label={i.checked ? `Rimetti ${i.name} da acquistare` : `Segna ${i.name} come preso`} className="flex min-h-12 flex-1 items-center gap-3 rounded-xl px-2 text-left">
        <span className={`grid size-7 place-items-center rounded-full ${i.checked ? "bg-basil text-plum animate-[pop_.3s_ease-out]" : "border-2 border-emerald-600/60"}`}>{i.checked ? <Check size={16} /> : null}</span>
        <span className={i.checked ? "line-through" : ""}><b>{i.name}</b> <span className="text-plum/70">{i.quantity ?? ""} {i.unit}</span></span>
        {i.isDefault && <Repeat size={16} className="text-emerald-700" aria-label="Default" />}
      </button>
      {i.checked && <Undo2 size={18} className="text-plum/40" aria-hidden />}
      <button aria-label={`Modifica ${i.name}`} onClick={() => setEdit(i)} className="rounded-lg p-2 hover:bg-plum/[.07]"><Pencil size={18} /></button>
      <button aria-label={`Elimina ${i.name}`} onClick={() => remove(i)} className="rounded-lg p-2 text-rose-600 hover:bg-rose-100"><Trash2 size={18} /></button>
    </li>
  );
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Lista della spesa</h1>
      {items.length === 0 && <Empty text="La lista è vuota. Carica un alimento per iniziare." />}
      {todo.length > 0 && <ul className="stagger space-y-2">{todo.map(row)}</ul>}
      {done.length > 0 && <><h2 className="font-bold text-plum/70">Presi ({done.length})</h2><ul className="stagger space-y-2">{done.map(row)}</ul></>}
      {edit && (
        <div className="fixed inset-0 z-50 grid place-items-end animate-[fade_.2s] bg-plum/40 sm:place-items-center" onClick={() => setEdit(null)}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="w-full max-w-md animate-[enter_.3s_ease-out] space-y-3 rounded-t-3xl bg-white p-5 sm:rounded-3xl">
            <h2 className="text-lg font-bold">Modifica elemento</h2>
            <input className={inp} aria-label="Nome" value={edit.name} maxLength={100} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            <div className="flex gap-3">
              <input className={inp} aria-label="Quantità" type="number" min="0" step="any" value={edit.quantity ?? ""} onChange={(e) => setEdit({ ...edit, quantity: e.target.value === "" ? null : Number(e.target.value) })} />
              <select className={`${inp} w-28`} aria-label="Unità" value={edit.unit} onChange={(e) => setEdit({ ...edit, unit: e.target.value as Unit })}><option value="g">g</option><option value="pz">pz</option></select>
            </div>
            <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-basil" checked={edit.isDefault} onChange={(e) => setEdit({ ...edit, isDefault: e.target.checked })} />Default</label>
            <div className="flex gap-2"><button type="button" className={`${btnSoft} flex-1`} onClick={() => setEdit(null)}>Annulla</button><button className={`${btnMain} flex-1`}>Salva</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
