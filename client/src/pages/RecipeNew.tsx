import { useState } from "react";
import RecipeForm from "../components/RecipeForm";
import { api } from "../api";
import { useToast } from "../components/ui";

export default function RecipeNew() {
  const toast = useToast(); const [k, setK] = useState(0);
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold">Carica ricetta</h1>
      <RecipeForm key={k} label="Carica ricetta" onSubmit={async (d) => { await api.addMeal(d); toast("Ricetta caricata"); setK(k + 1); }} />
    </div>
  );
}
