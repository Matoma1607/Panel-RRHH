import { useState, type FormEvent } from 'react';
import { Check, Copy, MessageCircle, Pencil, Trash2, Upload } from 'lucide-react';
import {
  ALL_BRANCHES,
  getBranchSlug,
  type Announcement,
  type BranchName,
  type CelebrationItem,
  type CompanyInfo,
  type DocumentItem,
} from '../types';
import { formatDate } from '../utils/dates';
import { Button, Card, cx, IconButton } from './ui';

interface Props {
  companyInfo: CompanyInfo;
  announcements: Announcement[];
  documents: DocumentItem[];
  celebrations: CelebrationItem[];
  onUpdateCompanyInfo: (info: CompanyInfo) => Promise<boolean>;
  onNavigateTab: (tab: string) => void;
  onNewAnnouncement: () => void;
  onEditAnnouncement: (a: Announcement) => void;
  onDeleteAnnouncement: (a: Announcement) => void;
  onAddComment: (id: string, text: string) => Promise<boolean>;
  onNewDocument: (branch?: BranchName) => void;
  onNewCelebration: () => void;
}

const input = 'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-teal-600';

/** Últimos comentarios de las sucursales, para responder sin buscar cada comunicado. */
function RecentComments({ announcements, onAddComment }: Pick<Props, 'announcements' | 'onAddComment'>) {
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [text, setText] = useState('');
  const comments = announcements
    .flatMap((a) => a.comments.map((c) => ({ ...c, announcement: a })))
    .filter((c) => c.authorName !== 'RRHH SOLMAR')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const send = async (e: FormEvent, announcementId: string) => {
    e.preventDefault();
    if (await onAddComment(announcementId, text)) {
      setText('');
      setReplyTo(null);
    }
  };

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Comentarios recientes</h2>
      {comments.length === 0 && <p className="mt-2 text-sm text-slate-600">Todavía no hay comentarios de las sucursales.</p>}
      <ul className="divide-y divide-line">
        {comments.map((c) => (
          <li key={c.id} className="py-4 last:pb-0">
            <p className="text-xs text-slate-600">
              <strong className="font-semibold text-ink">{c.authorName}</strong>, {formatDate(c.date)}
            </p>
            <p className="mt-0.5 text-sm break-words">{c.text}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-slate-600">
              <span className="min-w-0 truncate">En “{c.announcement.title}”</span>
              <button type="button" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)} className="py-1 font-semibold text-brand hover:underline">
                Responder
              </button>
            </p>
            {replyTo === c.id && (
              <form onSubmit={(e) => void send(e, c.announcement.id)} className="mt-2 flex gap-2">
                <input autoFocus required maxLength={1000} aria-label="Respuesta" value={text} onChange={(e) => setText(e.target.value)} className={input} />
                <Button type="submit" className="h-11">
                  Enviar
                </Button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Branches({ announcements, documents, onNewDocument }: Pick<Props, 'announcements' | 'documents' | 'onNewDocument'>) {
  const [copied, setCopied] = useState<BranchName | null>(null);
  const link = (b: BranchName) => `${location.origin}/?sucursal=${getBranchSlug(b)}`;

  const copy = async (b: BranchName) => {
    try {
      await navigator.clipboard.writeText(link(b));
      setCopied(b);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      window.prompt('Copiá el enlace:', link(b));
    }
  };

  const whatsapp = (b: BranchName) => {
    const text = `Hola, equipo de ${b}. Este es el enlace al portal interno de Óptica Solmar:\n${link(b)}\n\nLa primera vez les pide el código de la sucursal, que tiene la persona encargada. Conviene guardar el enlace en favoritos.\n\nRecursos Humanos`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <Card className="overflow-hidden">
      <div className="p-5 pb-3 sm:p-6 sm:pb-3">
        <h2 className="text-lg font-semibold">Sucursales</h2>
        <p className="mt-1 text-sm text-slate-600">
          El enlace abre el ingreso con la sucursal ya elegida. El código se pasa aparte, en persona o a quien esté a cargo.
        </p>
      </div>
      <ul className="divide-y divide-line">
        {ALL_BRANCHES.map((b) => {
          const docs = documents.filter((d) => d.targetBranch === b).length;
          const posts = announcements.filter((a) => a.targetBranch === b).length;
          return (
            <li key={b} className="flex items-center gap-2 px-5 py-2 sm:px-6">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{b}</p>
                <p className="text-xs text-slate-600">
                  {docs + posts === 0 ? 'Sin contenido propio' : `${docs} ${docs === 1 ? 'documento' : 'documentos'} y ${posts} ${posts === 1 ? 'comunicado' : 'comunicados'}`}
                </p>
              </div>
              <IconButton label={`Subir un documento para ${b}`} onClick={() => onNewDocument(b)}>
                <Upload className="size-4" />
              </IconButton>
              <IconButton label={`Enviar el enlace de ${b} por WhatsApp`} onClick={() => whatsapp(b)}>
                <MessageCircle className="size-4" />
              </IconButton>
              <IconButton label={copied === b ? 'Copiado' : `Copiar el enlace de ${b}`} onClick={() => void copy(b)}>
                {copied === b ? <Check className="size-4 text-teal-600" /> : <Copy className="size-4" />}
              </IconButton>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Company({ companyInfo, onUpdateCompanyInfo }: Pick<Props, 'companyInfo' | 'onUpdateCompanyInfo'>) {
  const [email, setEmail] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (email === null) return;
    setSaving(true);
    if (await onUpdateCompanyInfo({ ...companyInfo, contactHrEmail: email.trim() })) setEmail(null);
    setSaving(false);
  };
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Contacto de RRHH</h2>
      <p className="mt-1 text-sm text-slate-600">Es el correo que ven las sucursales para hacer consultas.</p>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input type="email" required aria-label="Correo de RRHH" value={email ?? companyInfo.contactHrEmail} onChange={(e) => setEmail(e.target.value)} className={input} />
        <Button type="submit" className="h-11" disabled={saving || email === null || email === companyInfo.contactHrEmail}>
          {saving ? 'Guardando…' : 'Guardar'}
        </Button>
      </form>
    </Card>
  );
}

export function AdminDashboard(p: Props) {
  const totals = [
    { tab: 'feed', label: 'Comunicados', value: p.announcements.length, action: 'Nuevo comunicado', onNew: p.onNewAnnouncement },
    { tab: 'documents', label: 'Documentos', value: p.documents.length, action: 'Subir documento', onNew: () => p.onNewDocument() },
    { tab: 'celebrations', label: 'Festejos', value: p.celebrations.length, action: 'Agregar festejo', onNew: p.onNewCelebration },
  ];
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold sm:text-3xl">Panel de RRHH</h1>

      <Card className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {totals.map((t) => (
          <div key={t.tab} className="flex items-center justify-between gap-3 p-5 sm:flex-col sm:items-start">
            <button type="button" onClick={() => p.onNavigateTab(t.tab)} className="text-left hover:underline">
              <span className="block text-3xl font-semibold tabular-nums">{t.value}</span>
              <span className="text-sm text-slate-600">{t.label}</span>
            </button>
            <Button variant="secondary" onClick={t.onNew}>
              {t.action}
            </Button>
          </div>
        ))}
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <h2 className="p-5 pb-3 text-lg font-semibold sm:p-6 sm:pb-3">Comunicados</h2>
            {p.announcements.length === 0 && <p className="px-6 pb-6 text-sm text-slate-600">Todavía no publicaste ninguno.</p>}
            <ul className="max-h-96 divide-y divide-line overflow-y-auto">
              {p.announcements.map((a) => (
                <li key={a.id} className="flex items-center gap-1 px-5 py-2.5 sm:px-6">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.title}</p>
                    <p className={cx('truncate text-xs', a.category === 'Urgente' ? 'font-semibold text-clay' : 'text-slate-600')}>
                      {a.category}, {formatDate(a.date)}, {a.targetBranch === 'Todas' || !a.targetBranch ? 'todas las sucursales' : a.targetBranch}
                    </p>
                  </div>
                  <IconButton label={`Editar ${a.title}`} onClick={() => p.onEditAnnouncement(a)}>
                    <Pencil className="size-4" />
                  </IconButton>
                  <IconButton label={`Eliminar ${a.title}`} onClick={() => p.onDeleteAnnouncement(a)} className="hover:text-red-700">
                    <Trash2 className="size-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
          </Card>
          <RecentComments announcements={p.announcements} onAddComment={p.onAddComment} />
          <Company companyInfo={p.companyInfo} onUpdateCompanyInfo={p.onUpdateCompanyInfo} />
        </div>
        <Branches announcements={p.announcements} documents={p.documents} onNewDocument={p.onNewDocument} />
      </div>
    </section>
  );
}
