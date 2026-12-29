import { useState, type FormEvent, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { backend } from '#backend';
import { UserError } from '../backend/types';
import { ALL_BRANCHES, type BranchName } from '../types';
import { Button } from './ui';

const field =
  'h-12 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-ink focus:border-teal-600 focus:outline-2 focus:outline-teal-600';

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
    </div>
  );
}

export function LoginScreen({ initialBranch }: { initialBranch: BranchName | null }) {
  const [mode, setMode] = useState<'branch' | 'admin'>('branch');
  const [branch, setBranch] = useState<BranchName | ''>(initialBranch ?? '');
  const [email, setEmail] = useState('');
  const [secret, setSecret] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const attempt = async (action: () => Promise<void>, done?: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      if (done) setMessage({ text: done, error: false });
    } catch (error) {
      setMessage({ text: error instanceof UserError ? error.message : 'No se pudo ingresar. Probá de nuevo.', error: true });
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'admin') void attempt(() => backend.loginAdmin(email, secret));
    else if (branch) void attempt(() => backend.loginBranch(branch, secret));
  };

  const switchMode = () => {
    setMode(mode === 'admin' ? 'branch' : 'admin');
    setSecret('');
    setVisible(false);
    setMessage(null);
  };

  const recover = () => {
    if (!email.trim()) return setMessage({ text: 'Escribí tu correo y volvé a tocar “Olvidé mi contraseña”.', error: true });
    void attempt(() => backend.sendPasswordReset(email), 'Si la cuenta existe, te llega un correo para crear una contraseña nueva.');
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex flex-col justify-between bg-ink px-6 py-8 text-white sm:px-10 lg:py-12">
        <p className="text-xl font-extrabold tracking-[0.18em]">SOLMAR</p>
        <div className="mt-8 max-w-md lg:my-auto">
          <h1 className="text-3xl leading-tight font-semibold text-balance lg:text-5xl">Portal interno</h1>
          <p className="mt-3 text-base text-teal-200 lg:text-lg">
            Comunicados, documentos y festejos del equipo, en un solo lugar.
          </p>
        </div>
        <p className="hidden text-sm text-teal-300 lg:block">Recursos Humanos, Óptica Solmar</p>
      </div>

      <div className="flex items-start justify-center bg-white px-6 py-10 sm:px-10 lg:items-center">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div>
            <h2 className="text-2xl font-semibold text-ink">{mode === 'admin' ? 'Ingreso de RRHH' : 'Ingresá a tu sucursal'}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {mode === 'admin'
                ? 'Para publicar y administrar el contenido.'
                : 'Pedile el código a la persona encargada. Se ingresa una sola vez por dispositivo.'}
            </p>
          </div>

          {mode === 'admin' ? (
            <Field id="email" label="Correo">
              <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
            </Field>
          ) : (
            <Field id="branch" label="Sucursal">
              <select id="branch" required value={branch} onChange={(e) => setBranch(e.target.value as BranchName)} className={field}>
                <option value="" disabled>
                  Elegí una sucursal
                </option>
                {ALL_BRANCHES.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </Field>
          )}

          <Field id="secret" label={mode === 'admin' ? 'Contraseña' : 'Código'}>
            <div className="relative">
              <input
                id="secret"
                type={mode === 'branch' || visible ? 'text' : 'password'}
                required
                autoComplete={mode === 'admin' ? 'current-password' : 'off'}
                autoCapitalize={mode === 'branch' ? 'characters' : 'none'}
                spellCheck={false}
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                className={`${field} ${mode === 'branch' ? 'font-semibold tracking-[0.15em] uppercase' : 'pr-12'}`}
              />
              {mode === 'admin' && (
                <button
                  type="button"
                  aria-label={visible ? 'Ocultar contraseña' : 'Ver contraseña'}
                  onClick={() => setVisible(!visible)}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-500 hover:text-ink"
                >
                  {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              )}
            </div>
          </Field>

          {message && (
            <p role="alert" className={`text-sm font-medium ${message.error ? 'text-red-700' : 'text-teal-700'}`}>
              {message.text}
            </p>
          )}

          <Button type="submit" disabled={busy} className="h-12 w-full text-base">
            {busy ? 'Ingresando…' : 'Ingresar'}
          </Button>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm font-semibold text-brand">
            <button type="button" onClick={switchMode} className="py-1 underline-offset-4 hover:underline">
              {mode === 'admin' ? 'Volver al ingreso por sucursal' : 'Soy de RRHH'}
            </button>
            {mode === 'admin' && (
              <button type="button" onClick={recover} className="py-1 underline-offset-4 hover:underline">
                Olvidé mi contraseña
              </button>
            )}
          </div>

          {import.meta.env.MODE === 'demo' && (
            <p className="rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-600">
              <strong className="text-ink">Vista previa con datos de ejemplo.</strong> Sucursal: código DEMO1234. RRHH:
              rrhh@ejemplo.com, contraseña demo1234.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
