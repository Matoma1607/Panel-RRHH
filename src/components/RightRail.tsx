import { ChevronRight, Mail } from 'lucide-react';
import type { CelebrationItem, DocumentItem } from '../types';
import { resolveCelebrationAvatar } from '../utils/avatarUtils';
import { getCelebrationCountdown, sortCelebrationsByUpcoming } from '../utils/celebrationUtils';
import { formatDate } from '../utils/dates';
import { Card } from './ui';

interface Props {
  celebrations: CelebrationItem[];
  documents: DocumentItem[];
  email: string;
  onCelebrations: () => void;
  onDocument: (id: string) => void;
}

const when = (days: number) => (days === 0 ? 'Hoy' : days === 1 ? 'Mañana' : `En ${days} días`);

export function RightRail({ celebrations, documents, email, onCelebrations, onDocument }: Props) {
  const upcoming = sortCelebrationsByUpcoming(celebrations)
    .map((item) => ({ item, days: getCelebrationCountdown(item.date)?.daysUntil }))
    .filter((c): c is { item: CelebrationItem; days: number } => c.days !== undefined && c.days <= 60)
    .slice(0, 4);

  return (
    <aside className="space-y-5">
      {upcoming.length > 0 && (
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Próximos festejos</h2>
            <button type="button" onClick={onCelebrations} className="py-1 text-xs font-semibold text-brand hover:underline">
              Ver todos
            </button>
          </div>
          <ul className="space-y-3">
            {upcoming.map(({ item, days }) => (
              <li key={item.id} className="flex items-center gap-3">
                <img src={resolveCelebrationAvatar(item.employeeName, item.avatar)} alt="" className="size-10 rounded-full object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.employeeName}</p>
                  <p className="truncate text-xs text-slate-600">{item.type === 'birthday' ? 'Cumpleaños' : 'Aniversario'}</p>
                </div>
                <span className={days === 0 ? 'text-xs font-bold text-clay' : 'text-xs text-slate-600'}>{when(days)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {documents.length > 0 && (
        <Card className="p-5">
          <h2 className="mb-2 font-semibold">Últimos documentos</h2>
          <ul className="-mx-2">
            {documents.slice(0, 3).map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => onDocument(d.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-canvas">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{d.title}</span>
                    <span className="text-xs text-slate-600">{formatDate(d.updatedDate)}</span>
                  </span>
                  <ChevronRight className="size-4 text-slate-500" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="px-1 text-sm text-slate-600">
        <p>¿Tenés una consulta para RRHH?</p>
        <a href={`mailto:${email}?subject=Consulta%20desde%20el%20portal`} className="mt-1 inline-flex items-center gap-2 font-semibold break-all text-brand hover:underline">
          <Mail className="size-4 shrink-0" /> {email}
        </a>
      </div>
    </aside>
  );
}
