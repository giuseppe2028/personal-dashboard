import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/layout/PageHeader.jsx";
import MealForm from "../components/meals/MealForm.jsx";
import Card from "../components/ui/Card.jsx";
import Toast from "../components/ui/Toast.jsx";
import { mealsApi } from "../api/apiClient.js";

export default function CaricaRicettaPage() {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (mealData) => {
    setLoading(true);
    try {
      const result = await mealsApi.create(mealData);
      setToast({ message: `Ricetta "${mealData.name}" creata con successo!`, type: "success" });
      setTimeout(() => navigate("/spesa/lista-ricette"), 1500);
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Carica Ricetta"
        subtitle="Crea una nuova ricetta"
        backTo="/spesa"
      />
      <Card>
        <MealForm onSubmit={handleSubmit} loading={loading} />
      </Card>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
