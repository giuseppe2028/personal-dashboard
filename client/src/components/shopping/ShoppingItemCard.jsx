import { Trash2, Pencil, Check } from "lucide-react";

export default function ShoppingItemCard({ item, isCompleted, onToggleComplete, onDelete, onEdit }) {
  return (
    <div
      className={`bg-surface-card rounded-xl shadow-sm border-2 p-4 flex items-center gap-4 transition-all duration-200 ${
        isCompleted ? "border-completed/30 opacity-60" : "border-transparent hover:shadow-md"
      }`}
    >
      {/* Checkbox */}
      <button
        onClick={() => onToggleComplete(item.id)}
        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
          isCompleted
            ? "bg-primary border-primary"
            : "border-gray-300 hover:border-primary"
        }`}
        aria-label="Segna come completato"
      >
        {isCompleted && <Check className="w-4 h-4 text-white" />}
      </button>

      {/* Item Info */}
      <div className={`flex-1 min-w-0 ${isCompleted ? "line-through text-completed" : ""}`}>
        <p className="font-semibold text-text-primary truncate">{item.name}</p>
        {item.quantity && (
          <p className="text-sm text-text-secondary">
            {item.quantity} {item.unit || "pz"}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={() => onEdit?.(item)}
          className="p-2 rounded-lg hover:bg-blue-50 transition-colors"
          aria-label="Modifica"
        >
          <Pencil className="w-4 h-4 text-edit" />
        </button>
        <button
          onClick={() => onDelete(item.id)}
          className="p-2 rounded-lg hover:bg-red-50 transition-colors"
          aria-label="Elimina"
        >
          <Trash2 className="w-4 h-4 text-danger" />
        </button>
      </div>
    </div>
  );
}
