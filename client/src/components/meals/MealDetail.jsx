import { Flame, Dumbbell, Droplets, Wheat, Clock, Trash2, ShoppingCart, UtensilsCrossed } from "lucide-react";
import Card from "../ui/Card.jsx";
import Button from "../ui/Button.jsx";
import IngredientRow from "./IngredientRow.jsx";

const nutritionItems = [
  { key: "kcal", label: "Kcal", icon: Flame, color: "bg-accent/10", iconColor: "text-accent", suffix: "" },
  { key: "protein", label: "Proteine", icon: Dumbbell, color: "bg-primary/10", iconColor: "text-primary", suffix: "g" },
  { key: "fat", label: "Grassi", icon: Droplets, color: "bg-secondary/10", iconColor: "text-secondary", suffix: "g" },
  { key: "carbs", label: "Carboidrati", icon: Wheat, color: "bg-accent-light/10", iconColor: "text-accent", suffix: "g" },
];

export default function MealDetail({ meal, onAddToCart, onAddAllToCart, onDelete, addingId }) {
  return (
    <div className="space-y-5">
      {/* Meal Header */}
      <Card>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-text-primary">{meal.name}</h2>
            {meal.description && (
              <p className="text-text-secondary mt-2">{meal.description}</p>
            )}
          </div>
          <button
            onClick={() => onDelete(meal.id)}
            className="p-2 rounded-lg hover:bg-red-50 transition-colors flex-shrink-0"
            aria-label="Elimina ricetta"
          >
            <Trash2 className="w-5 h-5 text-danger" />
          </button>
        </div>

        {/* Nutrition Stats — aligned grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          {nutritionItems.map(({ key, label, icon: NutIcon, color, iconColor, suffix }) => (
            <div key={key} className={`${color} rounded-xl p-3 flex flex-col items-center justify-center text-center`}>
              <NutIcon className={`w-5 h-5 ${iconColor} mb-1`} />
              <p className="text-lg font-bold text-text-primary leading-tight">
                {meal[key]}{suffix}
              </p>
              <p className="text-xs text-text-secondary mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Preparation */}
      {meal.preparation && (
        <Card>
          <h3 className="font-bold text-text-primary mb-2 flex items-center gap-2">
            <Clock className="w-5 h-5 text-secondary" />
            Preparazione · {meal.cookingTime} min
          </h3>
          <p className="text-text-secondary whitespace-pre-wrap">{meal.preparation}</p>
        </Card>
      )}

      {/* Ingredients */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-text-primary flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-primary" />
            Ingredienti
          </h3>
          {meal.Ingredients && meal.Ingredients.length > 0 && (
            <Button variant="accent" size="sm" onClick={onAddAllToCart}>
              <ShoppingCart className="w-4 h-4" />
              Aggiungi tutto
            </Button>
          )}
        </div>

        {meal.Ingredients && meal.Ingredients.length > 0 ? (
          <div className="space-y-2">
            {meal.Ingredients.map((ing) => (
              <IngredientRow
                key={ing.id}
                ingredient={ing}
                onAddToCart={onAddToCart}
                adding={addingId === ing.id}
              />
            ))}
          </div>
        ) : (
          <p className="text-text-secondary text-sm">Nessun ingrediente associato.</p>
        )}
      </Card>
    </div>
  );
}
