import { useState } from "react";
import PageHeader from "../components/layout/PageHeader.jsx";
import ShoppingForm from "../components/shopping/ShoppingForm.jsx";
import Card from "../components/ui/Card.jsx";
import Toast from "../components/ui/Toast.jsx";
import { shoppingApi } from "../api/apiClient.js";

export default function CaricaAlimentoPage() {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const handleSubmit = async (item) => {
    setLoading(true);
    try {
      await shoppingApi.add(item);
      setToast({ message: `"${item.name}" aggiunto alla lista!`, type: "success" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title="Carica Alimento" subtitle="Aggiungi un prodotto alla lista della spesa" backTo="/spesa" />
      <Card>
        <ShoppingForm onSubmit={handleSubmit} loading={loading} />
      </Card>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
