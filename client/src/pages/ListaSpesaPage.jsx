import { useState, useEffect, useCallback } from "react";
import PageHeader from "../components/layout/PageHeader.jsx";
import ShoppingItemCard from "../components/shopping/ShoppingItemCard.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import LoadingSpinner from "../components/ui/LoadingSpinner.jsx";
import Toast from "../components/ui/Toast.jsx";
import { shoppingApi } from "../api/apiClient.js";
import { ShoppingCart, CheckCircle } from "lucide-react";

const COMPLETED_KEY = "completedShoppingItems";

function getCompletedIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem(COMPLETED_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function saveCompletedIds(ids) {
  localStorage.setItem(COMPLETED_KEY, JSON.stringify([...ids]));
}

export default function ListaSpesaPage() {
  const [items, setItems] = useState([]);
  const [completedIds, setCompletedIds] = useState(getCompletedIds);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await shoppingApi.getAll();
      setItems(res.data || []);
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const toggleComplete = (id) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveCompletedIds(next);
      return next;
    });
  };

  const handleDelete = async (id) => {
    try {
      await shoppingApi.remove(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setCompletedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        saveCompletedIds(next);
        return next;
      });
      setToast({ message: "Elemento rimosso dalla lista", type: "success" });
    } catch (err) {
      setToast({ message: err.message, type: "error" });
    }
  };

  const activeItems = items.filter((item) => !completedIds.has(item.id));
  const completedItems = items.filter((item) => completedIds.has(item.id));

  if (loading) return <LoadingSpinner message="Caricamento lista della spesa..." />;

  return (
    <div>
      <PageHeader
        title="Lista della Spesa"
        subtitle={`${activeItems.length} da comprare${completedItems.length > 0 ? ` · ${completedItems.length} completati` : ""}`}
        backTo="/spesa"
      />

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="La lista è vuota"
          description="Aggiungi prodotti dalla sezione 'Carica Alimento' o da una ricetta."
        />
      ) : (
        <>
          {/* Active items */}
          <div className="space-y-3 mb-6">
            {activeItems.map((item) => (
              <ShoppingItemCard
                key={item.id}
                item={item}
                isCompleted={false}
                onToggleComplete={toggleComplete}
                onDelete={handleDelete}
              />
            ))}
          </div>

          {/* Completed section */}
          {completedItems.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-completed uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" />
                Completati ({completedItems.length})
              </h3>
              <div className="space-y-3">
                {completedItems.map((item) => (
                  <ShoppingItemCard
                    key={item.id}
                    item={item}
                    isCompleted={true}
                    onToggleComplete={toggleComplete}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
