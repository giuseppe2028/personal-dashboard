import { useEffect, useState } from "react";
import { X, CheckCircle, AlertCircle } from "lucide-react";

const typeStyles = {
  success: "bg-primary text-white",
  error: "bg-danger text-white",
  info: "bg-secondary text-white",
};

const typeIcons = {
  success: CheckCircle,
  error: AlertCircle,
  info: AlertCircle,
};

export default function Toast({ message, type = "success", onClose, duration = 3000 }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300);
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const Icon = typeIcons[type];

  return (
    <div
      className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg transition-all duration-300 ${
        typeStyles[type]
      } ${visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"}`}
    >
      <Icon className="w-5 h-5" />
      <span className="font-medium text-sm">{message}</span>
      <button onClick={() => { setVisible(false); setTimeout(onClose, 300); }} className="ml-2 hover:opacity-70">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
