import { useState, type FormEvent } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  ChefHat,
  House,
  KeyRound,
  ListChecks,
  LogOut,
  Menu,
  ShoppingBasket,
  Wallet,
  X,
} from "lucide-react";
import { api, setAuthToken } from "../api";
import { useAuth } from "../auth";
import { btnMain, btnSoft, inp, ToastProvider, useToast } from "./ui";
import InstallButton from "./InstallButton";

const tabs = [
  { to: "/", label: "Home", I: House, end: true },
  { to: "/spesa", label: "Spesa", I: ShoppingBasket, end: true },
  { to: "/spesa/lista", label: "Lista", I: ListChecks, end: false },
  { to: "/spesa/ricette", label: "Ricette", I: BookOpen, end: false },
  { to: "/finanze", label: "Finanze", I: Wallet, end: false },
];

function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 10 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      return toast("Minimo 10 caratteri con almeno una lettera e un numero", "err");
    }
    if (newPassword !== confirm) {
      return toast("Le nuove password non coincidono", "err");
    }
    setBusy(true);
    try {
      const refreshed = await api.authChangePassword({ currentPassword, newPassword });
      if (refreshed?.token) {
        setAuthToken(refreshed.token);
      }
      toast("Password aggiornata e altre sessioni revocate");
      onClose();
    } catch (err) {
      toast((err as Error).message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid animate-[fade_.2s] place-items-end bg-plum/40 backdrop-blur-[2px] sm:place-items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md animate-[enter_.25s_ease-out] space-y-4 rounded-t-3xl bg-white p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Cambia password</h2>
          <button type="button" aria-label="Chiudi" onClick={onClose} className="rounded-xl p-2 hover:bg-plum/5">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm font-semibold">
            Password attuale
            <input
              className={`${inp} mt-1`}
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <label className="block text-sm font-semibold">
            Nuova password (min. 10 caratteri, lettere + numeri)
            <input
              className={`${inp} mt-1`}
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
          <label className="block text-sm font-semibold">
            Conferma nuova password
            <input
              className={`${inp} mt-1`}
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose} className={`${btnSoft} flex-1`} disabled={busy}>
              Annulla
            </button>
            <button className={`${btnMain} flex-1`} disabled={busy}>
              {busy ? "Salvo…" : "Aggiorna"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function LayoutInner() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [showChangePass, setShowChangePass] = useState(false);
  const { pathname } = useLocation();
  const parts = pathname.split("/").filter(Boolean);
  const parent = "/" + parts.slice(0, -1).join("/");
  const isFinanze = pathname.startsWith("/finanze");
  const link = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3 py-3 font-semibold transition ${isActive ? "bg-basil" : "hover:bg-plum/5"}`;

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-plum/5 bg-white/80 px-4 pb-3 pt-[calc(.75rem+env(safe-area-inset-top))] backdrop-blur">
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

        <div className="ml-auto flex items-center gap-1">
          <InstallButton />
          <button
            type="button"
            title="Cambia password"
            aria-label="Cambia password"
            onClick={() => setShowChangePass(true)}
            className="rounded-xl p-2 text-plum/70 transition hover:bg-plum/5 hover:text-plum"
          >
            <KeyRound size={18} />
          </button>
          <button
            type="button"
            title={`Esci (${user?.username ?? ""})`}
            aria-label="Esci"
            onClick={logout}
            className="rounded-xl p-2 text-rose-600 transition hover:bg-rose-100"
          >
            <LogOut size={18} />
          </button>
        </div>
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
        className={`fixed inset-y-0 left-0 z-50 hidden w-72 flex-col justify-between bg-white p-4 shadow-2xl transition-transform duration-300 ease-out md:flex ${open ? "" : "-translate-x-full"}`}
      >
        <div>
          <button aria-label="Chiudi menu" onClick={() => setOpen(false)} className="mb-4 rounded-xl p-2 transition hover:bg-plum/5 active:rotate-90">
            <X />
          </button>
          <div className="space-y-1" onClick={() => setOpen(false)}>
            <NavLink to="/" end className={link}><House size={20} />Home</NavLink>
            <NavLink to="/spesa" className={link}><ShoppingBasket size={20} />Spesa</NavLink>
            <NavLink to="/finanze" className={link}><Wallet size={20} />Finanze</NavLink>
          </div>
        </div>
        <div className="space-y-1 border-t border-plum/10 pt-3">
          {user && (
            <p className="px-3 pb-1 text-xs font-semibold text-plum/55">
              Connesso come {user.displayName} (@{user.username})
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setShowChangePass(true);
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-plum/5"
          >
            <KeyRound size={18} /> Cambia password
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
          >
            <LogOut size={18} /> Esci
          </button>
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

      {showChangePass && <ChangePasswordModal onClose={() => setShowChangePass(false)} />}
    </>
  );
}

export default function Layout() {
  return (
    <ToastProvider>
      <LayoutInner />
    </ToastProvider>
  );
}
