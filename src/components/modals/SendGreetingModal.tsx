import { useState, type FormEvent } from 'react';
import type { BranchName, CelebrationItem } from '../../types';
import { Button, Dialog } from '../ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  celebration: CelebrationItem | null;
  currentUserName: string;
  userBranch?: BranchName;
  onSendGreeting: (id: string, greeting: { authorName: string; message: string }) => Promise<boolean>;
  onSaveUserName: (name: string) => void;
}

const IDEAS = {
  birthday: ['¡Muy feliz cumpleaños!', '¡Que pases un hermoso día!', '¡Un gran abrazo en tu día!'],
  anniversary: ['¡Feliz aniversario!', '¡Felicitaciones por un año más!', '¡Gracias por tu compromiso de siempre!'],
};

function Form({ onClose, celebration, currentUserName, userBranch, onSendGreeting, onSaveUserName }: Props & { celebration: CelebrationItem }) {
  const ideas = IDEAS[celebration.type];
  const [name, setName] = useState(currentUserName);
  const [message, setMessage] = useState(ideas[0]);
  const [sending, setSending] = useState(false);
  const input = 'w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-teal-600';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim() !== currentUserName) onSaveUserName(name);
    setSending(true);
    const sent = await onSendGreeting(celebration.id, { authorName: name, message });
    setSending(false);
    if (sent) onClose();
  };

  return (
    <Dialog title={`Saludar a ${celebration.employeeName}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="greet-name" className="mb-1 block text-sm font-semibold">Tu nombre</label>
          <input id="greet-name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className={`${input} h-11`} />
          {userBranch && <p className="mt-1 text-xs text-slate-600">Se muestra junto a tu sucursal, {userBranch}.</p>}
        </div>
        <div>
          <label htmlFor="greet-text" className="mb-1 block text-sm font-semibold">Mensaje</label>
          <textarea id="greet-text" required rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} className={`${input} py-2.5`} />
          <div className="mt-2 flex flex-wrap gap-2">
            {ideas.map((idea) => (
              <button key={idea} type="button" onClick={() => setMessage(idea)} className="min-h-9 rounded-full border border-line px-3 text-left text-xs hover:bg-canvas">
                {idea}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={sending}>{sending ? 'Enviando…' : 'Enviar saludo'}</Button>
        </div>
      </form>
    </Dialog>
  );
}

export function SendGreetingModal(props: Props) {
  return props.isOpen && props.celebration ? <Form key={props.celebration.id} {...props} celebration={props.celebration} /> : null;
}
