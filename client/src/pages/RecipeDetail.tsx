import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Clock, Flame, Pencil, Repeat, ShoppingBasket, Trash2 } from "lucide-react";
import { addToList, api, ensureIngredient, sortLists } from "../api";
import type { Meal, ShoppingList } from "../types";
import RecipeForm from "../components/RecipeForm";
import { btnMain, btnSoft, inp, Skeleton, useToast } from "../components/ui";

export default function RecipeDetail() {
  const id = Number(useParams().id);
  const nav = useNavigate();
  const toast = useToast();
  const [meal, setMeal] = useState<Meal | null>(null);
  const [edit, setEdit] = useState(false);
  const [sel, setSel] = useState<Set<number>>(new Set());

  useEffect(() => {
    api
      .meal(id)
      .then((m) => {
        setMeal(m);
        setSel(new Set(m.ingredients.map((_, i) => i)));
      })
      .catch((e) => {
        toast(e.message, "err");
        nav("..", { relative: "path" });
      });
    /* eslint-disable-next-line */
  }, [id]);

  const [lists, setLists] = useState<ShoppingList[]>([]);
  const [listId, setListId] = useState(0);
  useEffect(() => {
    api
      .lists()
      .then((l) => {
        const x = sortLists(l);
        setLists(x);
        setListId(x[0]?.id ?? 0);
      })
      .catch(() => {});
  }, []);

  if (!meal) return <Skeleton />;

  async function addToCart(asDefault: boolean) {
    const chosen = meal!.ingredients.filter((_, i) => sel.has(i));
    if (!chosen.length) return toast("Seleziona almeno un ingrediente", "err");
    try {
      for (const g of chosen) {
        const ing = g.ingredientId
          ? { id: g.ingredientId, name: g.name }
          : await ensureIngredient(g.name, asDefault);
        if (asDefault && g.ingredientId) {
          await api.updateIngredient(g.ingredientId, { default: true });
        }
        await addToList(
          await api.list(listId),
          ing,
          Math.max(1, Math.round(g.quantity)),
          g.unit,
          asDefault
        );
      }
      toast(asDefault ? "Aggiunti come default" : "Aggiunti alla lista");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  async function del() {
    if (!window.confirm(`Eliminare la ricetta "${meal!.name}"?`)) return;
    try {
      await api.deleteMeal(id);
      toast("Ricetta eliminata");
      nav("/spesa/ricette");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  if (edit) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Modifica ricetta</h1>
        <RecipeForm
          initial={meal}
          label="Salva modifiche"
          onSubmit={async (d) => {
            await api.updateMeal(id, {
              ...meal,
              ...d,
            });
            setMeal(await api.meal(id));
            setEdit(false);
            toast("Ricetta aggiornata");
          }}
        />
        <button className={`${btnSoft} w-full`} onClick={() => setEdit(false)}>
          Annulla
        </button>
      </div>
    );
  }

  const hasNutrition =
    (meal.kcal ?? 0) > 0 ||
    (meal.protein ?? 0) > 0 ||
    (meal.carb ?? 0) > 0 ||
    (meal.fat ?? 0) > 0 ||
    (meal.cookingTime ?? 0) > 0;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-2">
        <h1 className="text-2xl font-bold">{meal.name}</h1>
        <div className="flex">
          <button aria-label="Modifica ricetta" onClick={() => setEdit(true)} className="rounded-lg p-2 hover:bg-plum/[.07]">
            <Pencil />
          </button>
          <button aria-label="Elimina ricetta" onClick={del} className="rounded-lg p-2 text-rose-600 hover:bg-rose-100">
            <Trash2 />
          </button>
        </div>
      </div>

      {hasNutrition && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(meal.kcal ?? 0) > 0 && (
            <div className="rounded-2xl bg-lemon/60 p-3 text-center">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-plum/70">
                <Flame size={13} /> Kcal
              </div>
              <p className="text-lg font-extrabold">{meal.kcal}</p>
            </div>
          )}
          {(meal.protein ?? 0) > 0 && (
            <div className="rounded-2xl bg-basil/50 p-3 text-center">
              <div className="text-xs font-semibold text-plum/70">Proteine</div>
              <p className="text-lg font-extrabold">{meal.protein} g</p>
            </div>
          )}
          {(meal.carb ?? 0) > 0 && (
            <div className="rounded-2xl bg-sky/50 p-3 text-center">
              <div className="text-xs font-semibold text-plum/70">Carbo</div>
              <p className="text-lg font-extrabold">{meal.carb} g</p>
            </div>
          )}
          {(meal.fat ?? 0) > 0 && (
            <div className="rounded-2xl bg-tomato/50 p-3 text-center">
              <div className="text-xs font-semibold text-plum/70">Grassi</div>
              <p className="text-lg font-extrabold">{meal.fat} g</p>
            </div>
          )}
          {(meal.cookingTime ?? 0) > 0 && (
            <div className="rounded-2xl bg-white p-3 text-center shadow-[0_2px_10px_rgba(58,47,69,.06)]">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-plum/70">
                <Clock size={13} /> Tempo
              </div>
              <p className="text-lg font-extrabold">{meal.cookingTime} min</p>
            </div>
          )}
        </div>
      )}

      {meal.description && <p className="whitespace-pre-wrap text-plum/85">{meal.description}</p>}

      {meal.preparation && meal.preparation.trim() && (
        <div className="rounded-2xl bg-white p-4 shadow-[0_2px_12px_rgba(58,47,69,.06)]">
          <h2 className="mb-1.5 font-bold">Preparazione</h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-plum/85">
            {meal.preparation}
          </p>
        </div>
      )}

      {meal.ingredients.length > 0 && (
        <>
          <h2 className="font-bold">Ingredienti</h2>
          <ul className="stagger space-y-2">
            {meal.ingredients.map((g, i) => (
              <li key={i}>
                <label className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_2px_12px_rgba(58,47,69,.06)]">
                  <input
                    type="checkbox"
                    className="size-5 accent-emerald-600"
                    checked={sel.has(i)}
                    onChange={() =>
                      setSel((s) => {
                        const n = new Set(s);
                        if (n.has(i)) n.delete(i);
                        else n.add(i);
                        return n;
                      })
                    }
                  />
                  <b>{g.name}</b>
                  <span className="ml-auto text-plum/70">
                    {g.quantity} {g.unit}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <label className="block text-sm">
            Lista di destinazione
            <select
              className={inp}
              value={listId}
              onChange={(e) => setListId(Number(e.target.value))}
            >
              {lists.length === 0 && <option value={0}>Crea prima una lista</option>}
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button className={`${btnMain} flex-1`} disabled={!listId} onClick={() => addToCart(false)}>
              <ShoppingBasket size={18} />
              Aggiungi alla spesa
            </button>
            <button className={`${btnSoft} flex-1`} disabled={!listId} onClick={() => addToCart(true)}>
              <Repeat size={18} />
              Aggiungi come default
            </button>
          </div>
        </>
      )}
    </div>
  );
}
