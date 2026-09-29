import { Link } from "react-router-dom";
import { BookOpen, BookPlus, ListChecks, PackagePlus } from "lucide-react";
const cards = [
  { to: "alimento", t: "Carica alimento", d: "Aggiungi un prodotto alla spesa", I: PackagePlus, c: "bg-basil" },
  { to: "lista", t: "Lista della spesa", d: "Spunta, modifica ed elimina", I: ListChecks, c: "bg-tomato" },
  { to: "ricette/nuova", t: "Carica ricetta", d: "Nome, descrizione e ingredienti", I: BookPlus, c: "bg-lemon" },
  { to: "ricette", t: "Lista ricette", d: "Consulta e modifica le ricette", I: BookOpen, c: "bg-sky" },
];
export default function Spesa() {
  return (
    <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2">
      {cards.map(({ to, t, d, I, c }) => (
        <Link key={to} to={to} className={`${c} group flex min-h-36 flex-col justify-between rounded-3xl p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum/60`}>
          <span className="grid size-12 place-items-center rounded-2xl bg-white/60 transition duration-300 group-hover:rotate-6 group-hover:scale-110"><I size={26} /></span>
          <div><h2 className="text-xl font-bold">{t}</h2><p className="text-plum/75">{d}</p></div>
        </Link>
      ))}
    </div>
  );
}
