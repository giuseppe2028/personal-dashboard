import { ShoppingCart } from "lucide-react";
import Button from "../ui/Button.jsx";

export default function IngredientRow({ ingredient, onAddToCart, adding = false }) {
  return (
    <div className="flex items-center justify-between py-3 px-4 bg-surface rounded-xl">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-text-primary">{ingredient.name}</p>
        <div className="flex gap-4 text-xs text-text-secondary mt-1 tabular-nums">
          <span className="min-w-[60px]">{ingredient.kcal} kcal</span>
          <span className="min-w-[48px]">P {ingredient.protein}g</span>
          <span className="min-w-[48px]">G {ingredient.fat}g</span>
          <span className="min-w-[48px]">C {ingredient.carbs}g</span>
        </div>
      </div>
      <Button
        variant="accent"
        size="sm"
        onClick={() => onAddToCart(ingredient)}
        disabled={adding}
      >
        <ShoppingCart className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Spesa</span>
      </Button>
    </div>
  );
}
