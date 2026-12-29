import { useState, type FormEvent } from 'react';
import { Button, Dialog } from '../ui';

export function UserProfileModal({ currentName, onClose, onSaveName }: { currentName: string; onClose: () => void; onSaveName: (name: string) => void }) {
  const [name, setName] = useState(currentName);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSaveName(name);
    onClose();
  };
  return (
    <Dialog title="Tu nombre" onClose={onClose}>
      <form onSubmit={submit}>
        <label htmlFor="profile-name" className="mb-1 block text-sm text-slate-600">
          Aparece en tus comentarios y saludos. Se recuerda solo en este dispositivo.
        </label>
        <input
          id="profile-name"
          autoFocus
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm focus:outline-2 focus:outline-teal-600"
        />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit">Guardar</Button>
        </div>
      </form>
    </Dialog>
  );
}
