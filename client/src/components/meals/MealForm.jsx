import { useState } from "react";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import { X, Plus, Loader2 } from "lucide-react";

export default function MealForm({ onSubmit, loading = false }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState([]);
  const [ingredientInput, setIngredientInput] = useState("");
  const [errors, setErrors] = useState({});

  const addIngredient = () => {
    const trimmed = ingredientInput.trim();
    if (trimmed && !ingredients.includes(trimmed)) {
      setIngredients((prev) => [...prev, trimmed]);
      setIngredientInput("");
    }
  };

  const removeIngredient = (name) => {
    setIngredients((prev) => prev.filter((i) => i !== name));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addIngredient();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrors({ name: "Il nome della ricetta è obbligatorio" });
      return;
    }
    setErrors({});
    onSubmit({
      name: name.trim(),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(ingredients.length > 0 ? { ingredients } : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Input
        label="Nome ricetta *"
        id="meal-name"
        name="name"
        placeholder="es. Pasta alla carbonara, Risotto ai funghi..."
        value={name}
        onChange={(e) => { setName(e.target.value); setErrors({}); }}
        error={errors.name}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="meal-desc" className="text-sm font-medium text-text-secondary">
          Descrizione (opzionale)
        </label>
        <textarea
          id="meal-desc"
          placeholder="Descrivi brevemente la ricetta..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 bg-white text-text-primary placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-200 resize-none"
        />
      </div>

      {/* Ingredients dynamic list */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-text-secondary">
          Ingredienti (opzionale)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="es. Uova, Pecorino..."
            value={ingredientInput}
            onChange={(e) => setIngredientInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-200 bg-white text-text-primary placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-200"
          />
          <Button type="button" onClick={addIngredient} size="md" variant="secondary">
            <Plus className="w-4 h-4" />
          </Button>
        </div>

        {/* Ingredient chips */}
        {ingredients.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {ingredients.map((ing) => (
              <span
                key={ing}
                className="inline-flex items-center gap-1.5 bg-primary-light/20 text-primary font-medium text-sm px-3 py-1.5 rounded-full"
              >
                {ing}
                <button type="button" onClick={() => removeIngredient(ing)} className="hover:text-danger transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Creazione in corso...
          </>
        ) : (
          "Crea Ricetta"
        )}
      </Button>
    </form>
  );
}
