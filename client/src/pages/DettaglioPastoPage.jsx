import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import PageHeader from "../components/layout/PageHeader.jsx";
import MealDetail from "../components/meals/MealDetail.jsx";
import LoadingSpinner from "../components/ui/LoadingSpinner.jsx";
import Toast from "../components/ui/Toast.jsx";
import { mealsApi, shoppingApi } from "../api/apiClient.js";

export default function DettaglioPastoPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [meal, setMeal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchMeal = useCallback(async () => {
    setLoading(true);
    try {
      const res = await mealsApi.getById(id);
      setMeal(res.data);
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchMeal();
  }, [fetchMeal]);

  const handleAddToCart = async (ingredient) => {
    setAddingId(ingredient.id);
    try {
      await shoppingApi.add({ name: ingredient.name, quantity: 1, unit: "pz" });
      setToast({ message: `"${ingredient.name}" aggiunto alla spesa!`, type: "success" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    } finally {
      setAddingId(null);
    }
  };

  const handleAddAllToCart = async () => {
    if (!meal?.Ingredients) return;
    try {
      for (const ing of meal.Ingredients) {
        await shoppingApi.add({ name: ing.name, quantity: 1, unit: "pz" });
      }
      setToast({ message: "Tutti gli ingredienti aggiunti alla spesa!", type: "success" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    }
  };

  const handleDelete = async (mealId) => {
    if (!window.confirm("Sei sicuro di voler eliminare questa ricetta?")) return;
    try {
      await mealsApi.remove(mealId);
      setToast({ message: "Ricetta eliminata", type: "success" });
      setTimeout(() => navigate("/spesa/lista-ricette"), 1000);
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    }
  };

  if (loading) return <LoadingSpinner message="Caricamento ricetta..." />;
  if (!meal) return null;

  return (
    <div>
      <PageHeader
        title={meal.name}
        backTo="/spesa/lista-ricette"
      />
      <MealDetail
        meal={meal}
        onAddToCart={handleAddToCart}
        onAddAllToCart={handleAddAllToCart}
        onDelete={handleDelete}
        addingId={addingId}
      />
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
