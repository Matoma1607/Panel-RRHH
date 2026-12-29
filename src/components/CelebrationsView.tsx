import { useMemo, useState } from 'react';
import { MessageCircle, Pencil, Plus, Send, Share2, Trash2 } from 'lucide-react';
import type { BranchName, CelebrationItem } from '../types';
import { resolveCelebrationAvatar } from '../utils/avatarUtils';
import { getCelebrationCountdown, sortCelebrationsByUpcoming } from '../utils/celebrationUtils';
import { FilterChips } from './AnnouncementFeed';
import { GreetingsListModal } from './modals/GreetingsListModal';
import { SendGreetingModal } from './modals/SendGreetingModal';
import { ShareModal } from './modals/ShareModal';
import { Button, Card, cx, Dialog, EmptyState, IconButton, LoadError, Skeleton } from './ui';

interface Props {
  celebrations: CelebrationItem[];
  loading: boolean;
  failed: boolean;
  canPublish: boolean;
  userName: string;
  onSaveUserName: (name: string) => void;
  userBranch?: BranchName;
  onSendGreeting: (id: string, greeting?: { authorName: string; branch?: string; message?: string }) => Promise<boolean>;
  onNewCelebration: () => void;
  onEditCelebration: (c: CelebrationItem) => void;
  onDeleteCelebration: (id: string) => Promise<boolean>;
  globalSearch: string;
  setGlobalSearch: (text: string) => void;
}

const FILTERS = ['Todos', 'Cumpleaños', 'Aniversarios'] as const;
const when = (days?: number) =>
  days === undefined ? '' : days === 0 ? 'Hoy' : days === 1 ? 'Mañana' : `En ${days} días`;

export function CelebrationsView(p: Props) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Todos');
  const [greeting, setGreeting] = useState<CelebrationItem | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [sharing, setSharing] = useState<CelebrationItem | null>(null);
  const [deleting, setDeleting] = useState<CelebrationItem | null>(null);

  const q = p.globalSearch.trim().toLowerCase();
  const items = useMemo(
    () =>
      sortCelebrationsByUpcoming(p.celebrations)
        .filter(
          (c) =>
            (filter === 'Todos' || (filter === 'Cumpleaños') === (c.type === 'birthday')) &&
            (!q || `${c.employeeName} ${c.department} ${c.date}`.toLowerCase().includes(q))
        )
        .map((c) => ({ ...c, days: getCelebrationCountdown(c.date)?.daysUntil })),
    [p.celebrations, filter, q]
  );
  const viewing = p.celebrations.find((c) => c.id === viewingId);
  const today = items.filter((c) => c.days === 0);
  const rest = items.filter((c) => c.days !== 0);

  const whatsapp = (c: CelebrationItem) => {
    const text =
      c.type === 'birthday'
        ? `¡Hola, ${c.employeeName}! Todo el equipo de Solmar te desea un muy feliz cumpleaños.`
        : `¡Hola, ${c.employeeName}! Todo el equipo de Solmar te felicita por tu aniversario en la empresa.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  const reason = (c: CelebrationItem) =>
    c.type === 'birthday' ? 'Cumpleaños' : c.yearsAtCompany ? `${c.yearsAtCompany} años en la empresa` : 'Aniversario laboral';
  const avatar = (c: CelebrationItem) => resolveCelebrationAvatar(c.employeeName, c.avatar);

  const row = (c: (typeof items)[number], featured = false) => (
    <div key={c.id} className={cx('flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5', featured && 'bg-pink-50')}>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <img src={avatar(c)} alt="" className={cx('shrink-0 rounded-full object-cover', featured ? 'size-16' : 'size-12')} />
        <div className="min-w-0">
          <p className={cx('font-semibold', featured && 'text-lg')}>{c.employeeName}</p>
          <p className="text-sm text-slate-600">
            {reason(c)}, {c.department}
          </p>
          <p className="text-sm">
            <strong className={cx('font-semibold', c.days === 0 && 'text-clay')}>{when(c.days)}</strong>
            <span className="text-slate-600"> · {c.date}</span>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-1">
        {p.canPublish && (
          <>
            <IconButton label="Editar festejo" onClick={() => p.onEditCelebration(c)}>
              <Pencil className="size-4" />
            </IconButton>
            <IconButton label="Eliminar festejo" onClick={() => setDeleting(c)} className="hover:text-red-700">
              <Trash2 className="size-4" />
            </IconButton>
          </>
        )}
        <IconButton label="Felicitar por WhatsApp" onClick={() => whatsapp(c)}>
          <MessageCircle className="size-4" />
        </IconButton>
        <IconButton label="Compartir" onClick={() => setSharing(c)}>
          <Share2 className="size-4" />
        </IconButton>
        {c.greetingsCount > 0 && (
          <Button variant="quiet" className="px-3" onClick={() => setViewingId(c.id)}>
            {c.greetingsCount} {c.greetingsCount === 1 ? 'saludo' : 'saludos'}
          </Button>
        )}
        <Button variant={featured ? 'primary' : 'secondary'} onClick={() => setGreeting(c)}>
          <Send className="size-4" /> Saludar
        </Button>
      </div>
    </div>
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold sm:text-3xl">Festejos</h1>
          <p className="mt-1 text-sm text-slate-600">Cumpleaños y aniversarios del equipo, por fecha más cercana.</p>
        </div>
        {p.canPublish && (
          <Button onClick={p.onNewCelebration}>
            <Plus className="size-4" /> Agregar festejo
          </Button>
        )}
      </div>
      <FilterChips options={FILTERS} value={filter} onChange={setFilter} />

      {p.loading ? (
        <Skeleton label="Cargando festejos" />
      ) : p.failed ? (
        <LoadError />
      ) : items.length === 0 ? (
        <EmptyState
          title={q ? `No hay festejos con “${p.globalSearch.trim()}”` : 'No hay festejos cargados'}
          text={q ? 'Probá con otro nombre, área o mes.' : 'Cuando RRHH cargue las fechas, aparecen acá.'}
          action={q ? <Button variant="secondary" onClick={() => p.setGlobalSearch('')}>Borrar búsqueda</Button> : undefined}
        />
      ) : (
        <>
          {today.length > 0 && <Card className="divide-y divide-pink-200 overflow-hidden border-pink-200">{today.map((c) => row(c, true))}</Card>}
          {rest.length > 0 && <Card className="divide-y divide-line overflow-hidden">{rest.map((c) => row(c))}</Card>}
        </>
      )}

      <ShareModal isOpen={!!sharing} onClose={() => setSharing(null)} item={sharing} type="celebration" />
      <SendGreetingModal
        isOpen={!!greeting}
        onClose={() => setGreeting(null)}
        celebration={greeting}
        currentUserName={p.userName}
        userBranch={p.userBranch}
        onSendGreeting={p.onSendGreeting}
        onSaveUserName={p.onSaveUserName}
      />
      {viewing && (
        <GreetingsListModal
          celebration={viewing}
          onClose={() => setViewingId(null)}
          onGreet={() => {
            setGreeting(viewing);
            setViewingId(null);
          }}
        />
      )}
      {deleting && (
        <Dialog title={`¿Eliminar el festejo de ${deleting.employeeName}?`} onClose={() => setDeleting(null)}>
          <p className="text-sm text-slate-600">También se borran los saludos que recibió. No se puede recuperar.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                void p.onDeleteCelebration(deleting.id);
                setDeleting(null);
              }}
            >
              Eliminar
            </Button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
