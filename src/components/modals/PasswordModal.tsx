import { useState, type FormEvent } from 'react';
import { backend } from '#backend';
import { UserError } from '../../backend/types';
import { Button, Dialog } from '../ui';

const MIN = 12;
const FIELDS = [
  { id: 'current', label: 'Contraseña actual', autoComplete: 'current-password' },
  { id: 'next', label: 'Contraseña nueva', autoComplete: 'new-password' },
  { id: 'repeat', label: 'Repetí la contraseña nueva', autoComplete: 'new-password' },
] as const;

export function PasswordModal({ email, onClose, onChanged }: { email: string; onClose: () => void; onChanged: () => void }) {
  const [values, setValues] = useState({ current: '', next: '', repeat: '' });
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const problem = () => {
    if (values.next.length < MIN) return `La contraseña nueva tiene que tener al menos ${MIN} caracteres.`;
    // La clave anterior del portal quedó publicada en el historial del repositorio.
    if (/rrhh|solmar/i.test(values.next)) return 'No uses “RRHH” ni “Solmar”: son lo primero que alguien probaría.';
    if (values.next === values.current) return 'La contraseña nueva es igual a la actual.';
    if (values.next !== values.repeat) return 'Las contraseñas nuevas no coinciden.';
    return '';
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = problem();
    setError(found);
    if (found) return;
    setBusy(true);
    try {
      await backend.changePassword(values.current, values.next);
      onChanged();
      onClose();
    } catch (err) {
      setError(err instanceof UserError ? err.message : 'No se pudo cambiar la contraseña. Probá de nuevo.');
      setBusy(false);
    }
  };

  return (
    <Dialog title="Cambiar contraseña" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">
          Cuenta {email}. Usá una frase de varias palabras, de {MIN} caracteres o más.
        </p>
        <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
        {FIELDS.map((f) => (
          <div key={f.id}>
            <label htmlFor={`pw-${f.id}`} className="mb-1 block text-sm font-semibold">
              {f.label}
            </label>
            <input
              id={`pw-${f.id}`}
              type={visible ? 'text' : 'password'}
              required
              autoComplete={f.autoComplete}
              value={values[f.id]}
              onChange={(e) => setValues({ ...values, [f.id]: e.target.value })}
              className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm focus:outline-2 focus:outline-teal-600"
            />
          </div>
        ))}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="size-4" /> Mostrar contraseñas
        </label>
        {error && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Guardando…' : 'Cambiar contraseña'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
