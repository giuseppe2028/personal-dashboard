import { useState, useEffect, useCallback } from "react";
import PageHeader from "../components/layout/PageHeader.jsx";
import MealCard from "../components/meals/MealCard.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import LoadingSpinner from "../components/ui/LoadingSpinner.jsx";
import Toast from "../components/ui/Toast.jsx";
import { mealsApi } from "../api/apiClient.js";
import { BookOpen } from "lucide-react";

export default function ListaRicettePage() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const fetchMeals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mealsApi.getAll();
      setMeals(res.data || []);
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeals();
  }, [fetchMeals]);

  if (loading) return <LoadingSpinner message="Caricamento ricette..." />;

  return (
    <div>
      <PageHeader
        title="Lista Ricette"
        subtitle={`${meals.length} ricette salvate`}
        backTo="/spesa"
      />

      {meals.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Nessuna ricetta trovata"
          description="Crea la tua prima ricetta dalla sezione 'Carica Ricetta'."
        />
      ) : (
        <div className="space-y-3">
          {meals.map((meal) => (
            <MealCard key={meal.id} meal={meal} />
          ))}
        </div>
      )}

      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
