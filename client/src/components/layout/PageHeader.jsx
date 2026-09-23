import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function PageHeader({ title, subtitle, backTo }) {
  const navigate = useNavigate();

  return (
    <div className="mb-6">
      <div className="flex items-center gap-3 mb-1">
        {backTo && (
          <button
            onClick={() => navigate(backTo)}
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5 text-text-secondary" />
          </button>
        )}
        <h1 className="text-2xl font-bold text-text-primary">{title}</h1>
      </div>
      {subtitle && (
        <p className="text-text-secondary text-sm ml-11">{subtitle}</p>
      )}
    </div>
  );
}
