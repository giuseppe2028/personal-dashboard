import { useState } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { ArrowLeft, BookOpen, ChefHat, House, ListChecks, Menu, ShoppingBasket, Wallet, X } from "lucide-react";
import { ToastProvider } from "./ui";
import InstallButton from "./InstallButton";

const tabs = [
  { to: "/", label: "Home", I: House, end: true },
  { to: "/spesa", label: "Spesa", I: ShoppingBasket, end: true },
  { to: "/spesa/lista", label: "Lista", I: ListChecks, end: false },
  { to: "/spesa/ricette", label: "Ricette", I: BookOpen, end: false },
  { to: "/finanze", label: "Finanze", I: Wallet, end: false },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const parts = pathname.split("/").filter(Boolean);
  const parent = "/" + parts.slice(0, -1).join("/");
  const isFinanze = pathname.startsWith("/finanze");
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3 py-3 font-semibold transition ${isActive ? "bg-basil" : "hover:bg-plum/5"}`;

  return (
    <ToastProvider>
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-plum/5 bg-white/80 px-4 pb-3 pt-[calc(.75rem+env(safe-area-inset-top))] backdrop-blur">
        <button aria-label="Apri menu" onClick={() => setOpen(true)} className="hidden rounded-xl p-2 transition hover:bg-plum/5 active:scale-90 md:block">
          <Menu />
        </button>
        <Link to="/" className="flex items-center gap-2 text-lg font-bold">
          <span className="grid size-8 place-items-center rounded-xl bg-basil">
            <ChefHat size={18} />
          </span>
          Assistant
        </Link>
        <div className="ml-4 hidden items-center gap-1 md:flex">
          <NavLink to="/spesa" className={({ isActive }) => `rounded-xl px-3 py-1.5 text-sm font-semibold transition ${isActive ? "bg-basil" : "text-plum/70 hover:bg-plum/5"}`}>
            Spesa
          </NavLink>
          <NavLink to="/finanze" className={({ isActive }) => `rounded-xl px-3 py-1.5 text-sm font-semibold transition ${isActive ? "bg-sky" : "text-plum/70 hover:bg-plum/5"}`}>
            Finanze
          </NavLink>
        </div>
        <InstallButton />
      </header>
      {open && (
        <div
          className="fixed inset-0 z-40 hidden animate-[fade_.2s] bg-plum/40 backdrop-blur-[2px] md:block"
          onClick={() => setOpen(false)}
        />
      )}
      <nav
        aria-label="Menu principale"
        inert={!open}
        className={`fixed inset-y-0 left-0 z-50 hidden w-72 bg-white p-4 shadow-2xl transition-transform duration-300 ease-out md:block ${open ? "" : "-translate-x-full"}`}
      >
        <button aria-label="Chiudi menu" onClick={() => setOpen(false)} className="mb-4 rounded-xl p-2 transition hover:bg-plum/5 active:rotate-90">
          <X />
        </button>
        <div className="space-y-1" onClick={() => setOpen(false)}>
          <NavLink to="/" end className={link}><House size={20} />Home</NavLink>
          <NavLink to="/spesa" className={link}><ShoppingBasket size={20} />Spesa</NavLink>
          <NavLink to="/finanze" className={link}><Wallet size={20} />Finanze</NavLink>
        </div>
      </nav>
      <main className={`mx-auto p-4 pb-28 md:pb-24 ${isFinanze ? "max-w-5xl" : "max-w-3xl"}`}>
        {parts.length > 0 && (
          <Link
            to={parent}
            className="mb-4 inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold shadow-[0_2px_12px_rgba(58,47,69,.08)] transition hover:-translate-x-0.5 active:scale-95"
          >
            <ArrowLeft size={16} />Indietro
          </Link>
        )}
        <div key={pathname} className="animate-[enter_.35s_ease-out]">
          <Outlet />
        </div>
      </main>
      <nav aria-label="Navigazione" className="fixed inset-x-0 bottom-0 z-30 border-t border-plum/5 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1 p-1.5">
          {tabs.map(({ to, label, I, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition active:scale-95 ${isActive ? "bg-basil" : "text-plum/60"}`
              }
            >
              <I size={21} />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </ToastProvider>
  );
}
