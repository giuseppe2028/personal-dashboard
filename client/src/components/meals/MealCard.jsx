import { useNavigate } from "react-router-dom";
import { Clock, Flame } from "lucide-react";

export default function MealCard({ meal }) {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(`/spesa/ricetta/${meal.id}`)}
      className="w-full bg-surface-card rounded-xl shadow-sm border-2 border-transparent p-5 text-left transition-all duration-200 hover:shadow-md hover:border-primary-light/30 active:scale-[0.98]"
    >
      <h3 className="text-lg font-bold text-text-primary mb-1">{meal.name}</h3>
      {meal.description && (
        <p className="text-sm text-text-secondary mb-3 line-clamp-2">{meal.description}</p>
      )}
      <div className="flex items-center gap-4 text-sm text-text-secondary">
        <span className="inline-flex items-center gap-1">
          <Flame className="w-4 h-4 text-accent" />
          {meal.kcal} kcal
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="w-4 h-4 text-secondary" />
          {meal.cookingTime} min
        </span>
      </div>
    </button>
  );
}
