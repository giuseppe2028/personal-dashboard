import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { Check, Pencil, Plus, Repeat, Trash2, X } from "lucide-react";
import { addToList, api } from "../api";
import type { Ingredient, ListItem, ShoppingList, Unit } from "../types";
import { btnMain, btnSoft, Empty, inp, Skeleton, useToast } from "../components/ui";

const TIP = "Default: viene riproposto in ogni lista e riparte sempre da acquistare.";
const DefaultBadge = () => (
  <span tabIndex={0} aria-label={TIP} className="group relative grid size-6 shrink-0 place-items-center rounded-full bg-basil">
    <Repeat size={13} />
    <span role="tooltip" className="pointer-events-none absolute bottom-full right-0 z-10 mb-2 w-52 rounded-xl bg-plum p-2 text-xs font-medium text-white opacity-0 shadow-lg transition group-hover:opacity-100 group-focus:opacity-100">{TIP}</span>
  </span>
);
const Units = ({ value, onChange }: { value: Unit; onChange: (u: Unit) => void }) => (
  <select className={`${inp} w-24`} aria-label="Unità" value={value} onChange={(e) => onChange(e.target.value as Unit)}>
    <option value="g">g</option>
    <option value="pz">pz</option>
  </select>
);
const Sheet = ({ children, onClose }: { children: React.ReactNode; onClose: () => void }) => (
  <div className="fixed inset-0 z-50 grid animate-[fade_.2s] place-items-end bg-plum/40 sm:place-items-center" onClick={onClose}>
    <div onClick={(e) => e.stopPropagation()} className="flex max-h-[85vh] w-full max-w-md animate-[enter_.3s_ease-out] flex-col gap-3 rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-3xl">{children}</div>
  </div>
);

function Picker({ list, onClose, onAdded }: { list: ShoppingList; onClose: () => void; onAdded: () => void }) {
  const toast = useToast();
  const [all, setAll] = useState<Ingredient[] | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(0);
  const [v, setV] = useState<Record<number, { q: number; u: Unit; d: boolean }>>({});

  useEffect(() => {
    api.ingredients().then(setAll).catch((e) => { toast(e.message, "err"); setAll([]); });
  }, [toast]);

  const get = (i: Ingredient) => v[i.id] ?? { q: 1, u: "g" as Unit, d: i.default };
  const set = (i: Ingredient, p: Partial<{ q: number; u: Unit; d: boolean }>) =>
    setV((s) => ({ ...s, [i.id]: { ...get(i), ...p } }));

  async function add(i: Ingredient) {
    const x = get(i);
    if (!Number.isInteger(x.q) || x.q < 1) return toast("Quantità non valida (numero intero)", "err");
    setBusy(i.id);
    try {
      await addToList(await api.list(list.id), i, x.q, x.u, x.d);
      toast(`${i.name} aggiunto`);
      onAdded();
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setBusy(0);
    }
  }

  const shown = (all ?? []).filter((i) => i.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Sheet onClose={onClose}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Aggiungi ingredienti</h2>
        <button aria-label="Chiudi" onClick={onClose} className="rounded-lg p-2 hover:bg-plum/5"><X /></button>
      </div>
      <input className={inp} aria-label="Cerca" placeholder="Cerca ingrediente" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="-mx-1 flex-1 overflow-y-auto px-1">
        {!all ? (
          <Skeleton />
        ) : shown.length === 0 ? (
          <Empty text="Nessun ingrediente. Crealo da «Carica alimento»." />
        ) : (
          <ul className="space-y-2">
            {shown.map((i) => {
              const x = get(i);
              return (
                <li key={i.id} className="rounded-2xl bg-plum/[.04] p-3">
                  <p className="font-semibold">{i.name}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <input className={`${inp} w-20`} aria-label="Quantità" type="number" min="1" step="1" value={x.q} onChange={(e) => set(i, { q: Number(e.target.value) })} />
                    <Units value={x.u} onChange={(u) => set(i, { u })} />
                    <button type="button" aria-pressed={x.d} title="Segna come default" aria-label="Default" onClick={() => set(i, { d: !x.d })} className={`grid size-11 place-items-center rounded-xl border transition active:scale-90 ${x.d ? "border-transparent bg-basil" : "border-plum/15"}`}>
                      <Repeat size={18} />
                    </button>
                    <button aria-label={`Aggiungi ${i.name}`} disabled={busy === i.id} onClick={() => add(i)} className={`${btnMain} ml-auto !px-3`}>
                      <Plus size={20} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Sheet>
  );
}

export default function ListDetail() {
  const id = Number(useParams().id);
  const toast = useToast();
  const [list, setList] = useState<ShoppingList | null>(null);
  const [edit, setEdit] = useState<ListItem | null>(null);
  const [picker, setPicker] = useState(false);

  const load = useCallback(
    () => api.list(id).then(setList).catch((e) => toast(e.message, "err")),
    [id, toast]
  );
  useEffect(() => { load(); }, [load]);

  const patch = (ing: number, p: Partial<ListItem>) =>
    setList((l) => l && { ...l, items: l.items.map((x) => (x.ingredientId === ing ? { ...x, ...p } : x)) });

  async function toggle(i: ListItem) {
    patch(i.ingredientId, { checked: !i.checked });
    try {
      await api.toggleItem(id, i.ingredientId, !i.checked);
    } catch (e) {
      toast((e as Error).message, "err");
      load();
    }
  }

  async function remove(i: ListItem) {
    if (!window.confirm(`Togliere "${i.name}" dalla lista?`)) return;
    try {
      await api.deleteItem(id, i.ingredientId);
      setList((l) => l && { ...l, items: l.items.filter((x) => x.ingredientId !== i.ingredientId) });
      toast("Rimosso");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!edit) return;
    if (!Number.isInteger(edit.quantity) || edit.quantity < 1) {
      return toast("Quantità non valida (numero intero)", "err");
    }
    try {
      await api.updateItem(id, edit.ingredientId, {
        quantity: edit.quantity,
        unit: edit.unit,
        isDefault: edit.isDefault,
        checked: edit.checked,
      });
      patch(edit.ingredientId, edit);
      setEdit(null);
      toast("Modifiche salvate");
    } catch (err) {
      toast((err as Error).message, "err");
    }
  }

  if (!list) return <Skeleton />;
  const todo = list.items.filter((i) => !i.checked);
  const done = list.items.filter((i) => i.checked);
  const row = (i: ListItem) => (
    <li key={i.ingredientId} className={`flex items-center gap-2 rounded-2xl bg-white p-2 shadow-[0_2px_12px_rgba(58,47,69,.06)] ${i.checked ? "opacity-60" : ""}`}>
      <button onClick={() => toggle(i)} aria-label={i.checked ? `Rimetti ${i.name} da acquistare` : `Segna ${i.name} come preso`} className="flex min-h-12 flex-1 items-center gap-3 rounded-xl px-2 text-left">
        <span className={`grid size-7 shrink-0 place-items-center rounded-full ${i.checked ? "animate-[pop_.3s_ease-out] bg-basil" : "border-2 border-emerald-600/60"}`}>
          {i.checked && <Check size={16} />}
        </span>
        <span className={i.checked ? "line-through" : ""}>
          <b>{i.name}</b> <span className="text-plum/70">{i.quantity} {i.unit}</span>
        </span>
      </button>
      {i.isDefault && <DefaultBadge />}
      <button aria-label={`Modifica ${i.name}`} onClick={() => setEdit(i)} className="rounded-lg p-2 hover:bg-plum/[.07]"><Pencil size={18} /></button>
      <button aria-label={`Rimuovi ${i.name}`} onClick={() => remove(i)} className="rounded-lg p-2 text-rose-600 hover:bg-rose-100"><Trash2 size={18} /></button>
    </li>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{list.name}</h1>
        <button className={btnMain} onClick={() => setPicker(true)}><Plus size={18} />Ingrediente</button>
      </div>
      {list.items.length === 0 && <Empty text="Lista vuota. Aggiungi il primo ingrediente." />}
      {todo.length > 0 && <ul className="stagger space-y-2">{todo.map(row)}</ul>}
      {done.length > 0 && (
        <>
          <h2 className="font-bold text-plum/70">Presi ({done.length})</h2>
          <ul className="stagger space-y-2">{done.map(row)}</ul>
        </>
      )}
      {picker && <Picker list={list} onClose={() => setPicker(false)} onAdded={load} />}
      {edit && (
        <Sheet onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-3">
            <h2 className="text-lg font-bold">{edit.name}</h2>
            <div className="flex gap-3">
              <input className={inp} aria-label="Quantità" type="number" min="1" step="1" value={edit.quantity} onChange={(e) => setEdit({ ...edit, quantity: Number(e.target.value) })} />
              <Units value={edit.unit} onChange={(unit) => setEdit({ ...edit, unit })} />
            </div>
            <label className="flex items-center gap-3">
              <input type="checkbox" className="size-5 accent-emerald-600" checked={edit.isDefault} onChange={(e) => setEdit({ ...edit, isDefault: e.target.checked })} />
              Default
            </label>
            <div className="flex gap-2">
              <button type="button" className={`${btnSoft} flex-1`} onClick={() => setEdit(null)}>Annulla</button>
              <button className={`${btnMain} flex-1`}>Salva</button>
            </div>
          </form>
        </Sheet>
      )}
    </div>
  );
}
