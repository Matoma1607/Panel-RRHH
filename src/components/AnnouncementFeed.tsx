import { useEffect, useState, type FormEvent } from 'react';
import { Heart, MapPin, MessageSquare, Pencil, Pin, Plus, Share2, Trash2 } from 'lucide-react';
import { ALL_BRANCHES, type Announcement, type BranchName, type CategoryType } from '../types';
import { formatDate } from '../utils/dates';
import { ShareModal } from './modals/ShareModal';
import { Button, cx, EmptyState, IconButton, LoadError, Skeleton } from './ui';

const CATEGORIES = ['Todos', 'Urgente', 'General', 'Eventos', 'Políticas'] as const;

const TAG: Record<CategoryType, string> = {
  Urgente: 'bg-clay text-white',
  Eventos: 'bg-pink-100 text-pink-700',
  General: 'bg-teal-100 text-teal-800',
  Políticas: 'bg-slate-200 text-slate-800',
};

export const FilterChips = <T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) => (
  <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
    {options.map((o) => (
      <button
        key={o}
        type="button"
        aria-pressed={value === o}
        onClick={() => onChange(o)}
        className={cx(
          'h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
          value === o ? 'border-brand bg-brand text-white' : 'border-line bg-white text-slate-700 hover:border-slate-400'
        )}
      >
        {o}
      </button>
    ))}
  </div>
);

export const BranchFilter = ({ value, onChange }: { value: 'Todas' | BranchName; onChange: (v: 'Todas' | BranchName) => void }) => (
  <label className="flex items-center gap-2 text-sm text-slate-700">
    Ver como
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as BranchName)}
      className="h-10 min-w-0 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink"
    >
      <option value="Todas">Todas las sucursales</option>
      {ALL_BRANCHES.map((b) => (
        <option key={b}>{b}</option>
      ))}
    </select>
  </label>
);

export const visibleFor = (target: string | undefined, branch: 'Todas' | BranchName) =>
  branch === 'Todas' || !target || target === 'Todas' || target === branch;

/** Texto con párrafos y viñetas en el mismo orden en que se escribió. */
function Body({ text }: { text: string }) {
  const blocks: { bullets: boolean; lines: string[] }[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) {
      blocks.push({ bullets: false, lines: [] });
      continue;
    }
    const bullet = line.match(/^[•·\-*]\s+(.*)/);
    const last = blocks[blocks.length - 1];
    if (last?.lines.length && last.bullets === Boolean(bullet)) last.lines.push(bullet?.[1] ?? line);
    else blocks.push({ bullets: Boolean(bullet), lines: [bullet?.[1] ?? line] });
  }
  return (
    <div className="space-y-3 text-[0.9375rem] leading-relaxed text-slate-800">
      {blocks
        .filter((b) => b.lines.length)
        .map((b, i) =>
          b.bullets ? (
            <ul key={i} className="list-disc space-y-1 pl-5 marker:text-teal-600">
              {b.lines.map((l, j) => (
                <li key={j}>{l}</li>
              ))}
            </ul>
          ) : (
            <p key={i} className="break-words whitespace-pre-line">
              {b.lines.join('\n')}
            </p>
          )
        )}
    </div>
  );
}

function Comments({ item, userName, isAdmin, onComment, onSaveName }: { item: Announcement } & Pick<Props, 'userName' | 'isAdmin' | 'onComment' | 'onSaveName'>) {
  const [text, setText] = useState('');
  const [name, setName] = useState(userName);
  const [sending, setSending] = useState(false);
  const input = 'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-teal-600';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    if (!isAdmin && name.trim() !== userName) onSaveName(name);
    setSending(true);
    if (await onComment(item.id, text, name.trim())) setText('');
    setSending(false);
  };

  return (
    <div className="border-t border-line bg-canvas px-5 py-4 sm:px-6">
      {item.comments.length === 0 && <p className="text-sm text-slate-600">Todavía no hay comentarios.</p>}
      <ul className="space-y-4">
        {item.comments.map((c) => (
          <li key={c.id}>
            <p className="text-xs text-slate-600">
              <strong className="font-semibold text-ink">{c.authorName}</strong>
              <span className="ml-2">{formatDate(c.date)}</span>
            </p>
            <p className="mt-0.5 text-sm break-words">{c.text}</p>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        {!isAdmin && !userName && (
          <input aria-label="Tu nombre" placeholder="Tu nombre" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className={cx(input, 'sm:w-40')} />
        )}
        <input
          aria-label="Comentario"
          placeholder={isAdmin ? 'Responder como RRHH' : 'Escribí un comentario'}
          required
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={cx(input, 'sm:flex-1')}
        />
        <Button type="submit" disabled={sending} className="h-11">
          {sending ? 'Enviando…' : 'Comentar'}
        </Button>
      </form>
    </div>
  );
}

function AnnouncementCard({ item, highlighted, ...p }: { item: Announcement; highlighted: boolean } & Props) {
  const long = item.content.length > 420;
  const [expanded, setExpanded] = useState(highlighted || !long);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const action = 'inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-canvas';

  return (
    <article
      id={`announcement-${item.id}`}
      className={cx('scroll-mt-20 overflow-hidden rounded-xl border bg-white', highlighted ? 'border-teal-600 ring-2 ring-teal-200' : 'border-line')}
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
            <span className={cx('rounded-full px-2.5 py-0.5 font-semibold', TAG[item.category] ?? TAG.General)}>{item.category}</span>
            {item.pinned && (
              <span className="inline-flex items-center gap-1 font-medium text-ink">
                <Pin className="size-3.5" /> Fijado
              </span>
            )}
            {item.targetBranch && item.targetBranch !== 'Todas' && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" /> {item.targetBranch}
              </span>
            )}
            <time>{formatDate(item.date)}</time>
          </div>
          {p.isAdmin && (
            <div className="-mt-2 -mr-2 flex">
              <IconButton label="Editar comunicado" onClick={() => p.onEdit(item)}>
                <Pencil className="size-4" />
              </IconButton>
              <IconButton label="Eliminar comunicado" onClick={() => p.onDelete(item)} className="hover:text-red-700">
                <Trash2 className="size-4" />
              </IconButton>
            </div>
          )}
        </div>
        <h3 className="mt-3 mb-3 text-xl leading-snug font-semibold text-balance">{item.title}</h3>
        <div className={cx(!expanded && 'max-h-36 overflow-hidden [mask-image:linear-gradient(#000_55%,transparent)]')}>
          <Body text={item.content} />
        </div>
        {long && (
          <button type="button" onClick={() => setExpanded(!expanded)} className="mt-2 py-1 text-sm font-semibold text-brand hover:underline">
            {expanded ? 'Mostrar menos' : 'Leer completo'}
          </button>
        )}
        {item.imageUrl && (
          <img src={item.imageUrl} alt="" loading="lazy" className="mt-4 max-h-[28rem] w-full rounded-lg bg-canvas object-contain" />
        )}
      </div>
      <div className="flex flex-wrap items-center border-t border-line px-2 py-1.5 sm:px-3">
        <button
          type="button"
          aria-pressed={item.likedBySession}
          aria-label={`Me gusta, ${item.likes}`}
          onClick={() => p.onLike(item.id)}
          className={cx(action, item.likedBySession && 'text-clay')}
        >
          <Heart className={cx('size-4', item.likedBySession && 'fill-current')} /> {item.likes}
        </button>
        <button type="button" aria-expanded={commentsOpen} onClick={() => setCommentsOpen(!commentsOpen)} className={action}>
          <MessageSquare className="size-4" />
          {item.comments.length === 0 ? 'Comentar' : item.comments.length === 1 ? '1 comentario' : `${item.comments.length} comentarios`}
        </button>
        <button type="button" onClick={() => setSharing(true)} className={cx(action, 'ml-auto')}>
          <Share2 className="size-4" /> Compartir
        </button>
      </div>
      {commentsOpen && <Comments item={item} {...p} />}
      {sharing && <ShareModal isOpen onClose={() => setSharing(false)} item={item} type="announcement" />}
    </article>
  );
}

interface Props {
  announcements: Announcement[];
  loading: boolean;
  failed: boolean;
  isAdmin: boolean;
  search: string;
  highlightedId: string | null;
  userName: string;
  onSaveName: (name: string) => void;
  onLike: (id: string) => void;
  onComment: (id: string, text: string, name: string) => Promise<boolean>;
  onNew: () => void;
  onEdit: (a: Announcement) => void;
  onDelete: (a: Announcement) => void;
}

export function AnnouncementFeed(props: Props) {
  const { announcements, loading, failed, isAdmin, search, highlightedId, userName, onNew } = props;
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Todos');
  const [branch, setBranch] = useState<'Todas' | BranchName>('Todas');

  useEffect(() => {
    if (highlightedId && !loading) {
      document.getElementById(`announcement-${highlightedId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [highlightedId, loading]);

  const q = search.trim().toLowerCase();
  const items = announcements
    .filter(
      (a) =>
        visibleFor(a.targetBranch, branch) &&
        (category === 'Todos' || a.category === category) &&
        (!q || `${a.title} ${a.content} ${a.category}`.toLowerCase().includes(q))
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const today = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600 first-letter:uppercase">{today}</p>
          <h1 className="text-2xl font-semibold sm:text-3xl">{userName ? `Hola, ${userName}` : 'Novedades'}</h1>
        </div>
        {isAdmin && (
          <Button onClick={onNew}>
            <Plus className="size-4" /> Nuevo comunicado
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips options={CATEGORIES} value={category} onChange={setCategory} />
        {isAdmin && <BranchFilter value={branch} onChange={setBranch} />}
      </div>
      {loading ? (
        <Skeleton label="Cargando comunicados" />
      ) : failed ? (
        <LoadError />
      ) : items.length === 0 ? (
        <EmptyState
          title={q ? `No hay comunicados con “${search.trim()}”` : 'No hay comunicados'}
          text={q ? 'Probá con otra palabra o borrá la búsqueda.' : 'Cuando RRHH publique uno, aparece acá.'}
        />
      ) : (
        items.map((a) => <AnnouncementCard key={a.id} item={a} highlighted={a.id === highlightedId} {...props} />)
      )}
    </section>
  );
}
