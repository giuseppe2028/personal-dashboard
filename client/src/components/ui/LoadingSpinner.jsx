import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ message = "Caricamento..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <Loader2 className="w-10 h-10 text-primary animate-spin" />
      <p className="text-text-secondary text-sm">{message}</p>
    </div>
  );
}
