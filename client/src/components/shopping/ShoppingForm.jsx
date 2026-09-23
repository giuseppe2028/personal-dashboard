import { useState } from "react";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import { Plus } from "lucide-react";

const UNITS = ["pz", "g", "kg", "ml", "l"];

export default function ShoppingForm({ onSubmit, loading = false }) {
  const [formData, setFormData] = useState({ name: "", quantity: "", unit: "pz" });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Il nome è obbligatorio";
    if (formData.quantity && (isNaN(formData.quantity) || Number(formData.quantity) < 0)) {
      newErrors.quantity = "La quantità deve essere un numero positivo";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: formData.name.trim(),
      unit: formData.unit,
      ...(formData.quantity ? { quantity: Number(formData.quantity) } : {}),
    };

    onSubmit(payload);
    setFormData({ name: "", quantity: "", unit: "pz" });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Nome alimento"
        id="name"
        name="name"
        placeholder="es. Pomodori, Latte, Pane..."
        value={formData.name}
        onChange={handleChange}
        error={errors.name}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Quantità"
          id="quantity"
          name="quantity"
          type="number"
          min="0"
          step="0.1"
          placeholder="es. 2"
          value={formData.quantity}
          onChange={handleChange}
          error={errors.quantity}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="unit" className="text-sm font-medium text-text-secondary">
            Unità
          </label>
          <select
            id="unit"
            name="unit"
            value={formData.unit}
            onChange={handleChange}
            className="w-full h-[50px] px-4 rounded-xl border-2 border-gray-200 bg-white text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all duration-200"
          >
            {UNITS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>
      </div>

      <Button type="submit" disabled={loading} className="w-full mt-2">
        {loading ? "Aggiungendo..." : (
          <>
            <Plus className="w-4 h-4" />
            Aggiungi alla lista
          </>
        )}
      </Button>
    </form>
  );
}
