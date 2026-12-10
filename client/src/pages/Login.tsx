import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Lock, ShieldCheck, UserPlus } from "lucide-react";
import { useAuth } from "../auth";
import { btnMain, inp } from "../components/ui";

export default function Login() {
  const { initialized, login, setup } = useAuth();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!initialized) {
      if (password.length < 10 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
        return setError("La password deve avere almeno 10 caratteri, con almeno una lettera e un numero.");
      }
      if (password !== confirm) {
        return setError("Le due password non coincidono.");
      }
    }

    setBusy(true);
    try {
      if (initialized) {
        await login(username.trim(), password);
      } else {
        await setup(username.trim(), password, displayName.trim() || username.trim());
      }
    } catch (err) {
      setError((err as Error).message || "Autenticazione fallita");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4">
      <div aria-hidden className="pointer-events-none fixed -left-16 top-8 size-64 rounded-full bg-basil/55 blur-3xl" />
      <div aria-hidden className="pointer-events-none fixed -right-16 bottom-8 size-72 rounded-full bg-sky/60 blur-3xl" />

      <div className="relative w-full max-w-md animate-[enter_.35s_ease-out] rounded-[2rem] bg-white p-7 shadow-[0_12px_40px_rgba(58,47,69,.12)]">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-3 grid size-16 place-items-center rounded-2xl bg-lemon shadow-md">
            {initialized ? <Lock size={28} /> : <UserPlus size={28} />}
          </span>
          <h1 className="text-2xl font-extrabold">
            {initialized ? "Accedi ad Assistant" : "Configura il tuo account"}
          </h1>
          <p className="mt-1 text-sm text-plum/65">
            {initialized
              ? "Area protetta: inserisci le tue credenziali per continuare."
              : "Primo avvio: crea l'account amministratore. Dopo il setup la registrazione si bloccherà automaticamente."}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-2xl bg-tomato/70 px-4 py-3 text-sm font-semibold text-plum"
          >
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3.5">
          {!initialized && (
            <label className="block text-sm font-semibold">
              Nome visualizzato
              <input
                className={`${inp} mt-1`}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Es. Giuseppe"
                maxLength={64}
                autoComplete="name"
              />
            </label>
          )}

          <label className="block text-sm font-semibold">
            Username
            <input
              className={`${inp} mt-1`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="giuseppe"
              maxLength={32}
              autoComplete="username"
              autoCapitalize="none"
              required
            />
          </label>

          <label className="block text-sm font-semibold">
            Password
            <div className="relative mt-1">
              <input
                className={`${inp} pr-11`}
                type={showPass ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={initialized ? "••••••••" : "Min. 10 caratteri (lettere + numeri)"}
                autoComplete={initialized ? "current-password" : "new-password"}
                required
              />
              <button
                type="button"
                aria-label={showPass ? "Nascondi password" : "Mostra password"}
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-plum/60 hover:bg-plum/5"
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          {!initialized && (
            <label className="block text-sm font-semibold">
              Conferma password
              <input
                className={`${inp} mt-1`}
                type={showPass ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Ripeti la password"
                autoComplete="new-password"
                required
              />
            </label>
          )}

          <button className={`${btnMain} mt-2 w-full`} disabled={busy}>
            <ShieldCheck size={18} />
            {busy
              ? "Verifica in corso…"
              : initialized
              ? "Accedi"
              : "Crea account e accedi"}
          </button>
        </form>
      </div>
    </div>
  );
}
