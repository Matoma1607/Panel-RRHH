import { useState } from 'react';
import { Copy, Link as LinkIcon, Mail, MessageCircle } from 'lucide-react';
import { getBranchSlug, type Announcement, type CelebrationItem, type DocumentItem } from '../../types';
import { formatDate } from '../../utils/dates';
import { Button, Dialog } from '../ui';

type Shared =
  | { type: 'announcement'; item: Announcement | null }
  | { type: 'document'; item: DocumentItem | null }
  | { type: 'celebration'; item: CelebrationItem | null };

type Props = { isOpen: boolean; onClose: () => void } & Shared;

function compose(shared: Shared): { title: string; url: string; text: string } | null {
  const base = `${location.origin}/`;
  const branch = (b?: string) => (b && b !== 'Todas' ? `&sucursal=${getBranchSlug(b as never)}` : '');
  if (shared.type === 'announcement' && shared.item) {
    const a = shared.item;
    const url = `${base}?announcement=${a.id}${branch(a.targetBranch)}`;
    return { title: a.title, url, text: `*${a.title}*\nRRHH Solmar, ${formatDate(a.date)}\n\n${a.content}\n\nVer en el portal: ${url}` };
  }
  if (shared.type === 'document' && shared.item) {
    const d = shared.item;
    const url = `${base}?document=${d.id}${branch(d.targetBranch)}`;
    return { title: d.title, url, text: `*${d.title}*\n${d.description}\n\nVer y descargar en el portal: ${url}` };
  }
  if (shared.type === 'celebration' && shared.item) {
    const c = shared.item;
    const url = `${base}?tab=celebrations`;
    const reason = c.type === 'birthday' ? 'cumple años' : 'cumple un nuevo aniversario en la empresa';
    return { title: `Festejo de ${c.employeeName}`, url, text: `*${c.employeeName}* (${c.department}) ${reason} el ${c.date}.\n\nDejale tu saludo en el portal: ${url}` };
  }
  return null;
}

export function ShareModal({ isOpen, onClose, ...shared }: Props) {
  const [copied, setCopied] = useState('');
  const content = compose(shared);
  if (!isOpen || !content) return null;
  const { title, url, text } = content;

  const copy = async (value: string, what: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(what);
      setTimeout(() => setCopied(''), 2500);
    } catch {
      setCopied('El navegador no permitió copiar. Seleccioná el texto y copialo a mano.');
    }
  };
  const open = (link: string) => window.open(link, '_blank', 'noopener');

  return (
    <Dialog title="Compartir" onClose={onClose}>
      <p className="max-h-52 overflow-y-auto rounded-lg bg-canvas p-4 text-sm break-words whitespace-pre-line select-text">{text}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button onClick={() => open(`https://wa.me/?text=${encodeURIComponent(text)}`)}>
          <MessageCircle className="size-4" /> WhatsApp
        </Button>
        <Button variant="secondary" onClick={() => open(`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`)}>
          <Mail className="size-4" /> Correo
        </Button>
        <Button variant="secondary" onClick={() => void copy(text, 'Texto copiado')}>
          <Copy className="size-4" /> Copiar texto
        </Button>
        <Button variant="secondary" onClick={() => void copy(url, 'Enlace copiado')}>
          <LinkIcon className="size-4" /> Copiar enlace
        </Button>
      </div>
      <p role="status" className="mt-3 min-h-5 text-sm font-medium text-teal-700">{copied}</p>
    </Dialog>
  );
}
