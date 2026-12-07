import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ClipboardList, Plus, Trash2 } from "lucide-react";
import { api, sortLists } from "../api";
import type { ShoppingList } from "../types";
import { btnMain, clean, Empty, inp, Skeleton, useToast } from "../components/ui";

export default function ShoppingLists() {
  const toast = useToast();
  const nav = useNavigate();
  const [lists, setLists] = useState<ShoppingList[] | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .lists()
      .then((l) => setLists(sortLists(l)))
      .catch((e) => {
        toast(e.message, "err");
        setLists([]);
      });
  }, [toast]);

  async function create(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const l = await api.createList(
        clean(name) || `Spesa ${new Date().toLocaleDateString("it-IT")}`
      );
      nav(`/spesa/lista/${l.id}`);
    } catch (err) {
      toast((err as Error).message, "err");
      setBusy(false);
    }
  }

  async function remove(l: ShoppingList) {
    if (!window.confirm(`Eliminare la lista "${l.name}"?`)) return;
    try {
      await api.deleteList(l.id);
      setLists((p) => p!.filter((x) => x.id !== l.id));
      toast("Lista eliminata");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Le tue liste</h1>
      <form onSubmit={create} className="flex gap-2">
        <input
          className={inp}
          aria-label="Nome nuova lista"
          placeholder="Nome nuova lista (facoltativo)"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className={btnMain} disabled={busy}>
          <Plus size={18} />
          Crea
        </button>
      </form>
      {!lists ? (
        <Skeleton />
      ) : lists.length === 0 ? (
        <Empty text="Nessuna lista. Creane una per iniziare." />
      ) : (
        <ul className="stagger space-y-2">
          {lists.map((l) => {
            const formattedDate = l.createdAt
              ? new Date(l.createdAt).toLocaleDateString("it-IT")
              : null;
            const meta = [
              formattedDate,
              l.count !== null ? `${l.count} ingredienti` : null,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li
                key={l.id}
                className="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-[0_2px_12px_rgba(58,47,69,.06)] transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <Link
                  to={`/spesa/lista/${l.id}`}
                  className="flex min-h-14 flex-1 items-center gap-3 rounded-xl px-2"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-tomato">
                    <ClipboardList size={20} />
                  </span>
                  <span>
                    <b className="block">{l.name}</b>
                    {meta && <span className="text-sm text-plum/70">{meta}</span>}
                  </span>
                </Link>
                <button
                  aria-label={`Elimina ${l.name}`}
                  onClick={() => remove(l)}
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 size={18} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
