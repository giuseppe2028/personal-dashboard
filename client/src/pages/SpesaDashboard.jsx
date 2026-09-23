import { Carrot, ClipboardList, ChefHat, BookOpen } from "lucide-react";
import DashboardCard from "../components/dashboard/DashboardCard.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";

const sections = [
  {
    icon: Carrot,
    title: "Carica Alimento",
    subtitle: "Aggiungi un prodotto alla lista della spesa",
    to: "/spesa/carica-alimento",
    color: "bg-accent-light/20",
  },
  {
    icon: ClipboardList,
    title: "Lista della Spesa",
    subtitle: "Visualizza e gestisci la tua lista",
    to: "/spesa/lista-spesa",
    color: "bg-primary-light/20",
  },
  {
    icon: ChefHat,
    title: "Carica Ricetta",
    subtitle: "Crea una nuova ricetta",
    to: "/spesa/carica-ricetta",
    color: "bg-secondary/20",
  },
  {
    icon: BookOpen,
    title: "Lista Ricette",
    subtitle: "Sfoglia tutte le tue ricette",
    to: "/spesa/lista-ricette",
    color: "bg-primary-light/20",
  },
];

export default function SpesaDashboard() {
  return (
    <div>
      <PageHeader title="Spesa" subtitle="Gestisci la tua lista della spesa e le ricette" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {sections.map((section) => (
          <DashboardCard key={section.to} {...section} />
        ))}
      </div>
    </div>
  );
}
