import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { api } from "../api";
import type { Meal } from "../types";
import { Empty, Skeleton, useToast } from "../components/ui";

export default function Recipes() {
  const toast = useToast(); const [meals, setMeals] = useState<Meal[] | null>(null);
  useEffect(() => { api.meals().then(setMeals).catch((e) => { toast(e.message, "err"); setMeals([]); }); /* eslint-disable-next-line */ }, []);
  if (!meals) return <Skeleton />;
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Lista ricette</h1>
      {meals.length === 0 ? <Empty text="Nessuna ricetta. Caricane una dal menu Spesa." /> :
        <ul className="stagger space-y-2">{meals.map((m) => (
          <li key={m.id}><Link to={String(m.id)} className="flex items-center justify-between rounded-2xl bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md active:scale-[.99] shadow-[0_2px_12px_rgba(58,47,69,.06)]">
            <span><b>{m.name}</b><span className="block text-sm text-plum/70">{m.ingredients.length} ingredienti</span></span><ChevronRight />
          </Link></li>))}</ul>}
    </div>
  );
}
