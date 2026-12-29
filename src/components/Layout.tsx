import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Bell, Cake, FileText, KeyRound, LogOut, Newspaper, Search, Settings, Trash2, User, X } from 'lucide-react';
import type { Session } from '../backend/types';
import type { HRData } from '../hooks/useHRData';
import { askNoticePermission, noticePermission } from '../services/deviceNotifications';
import type { AppNotification } from '../types';
import { cx, IconButton } from './ui';

export type Tab = 'feed' | 'documents' | 'celebrations' | 'admin';

const TABS = [
  { id: 'feed', label: 'Novedades', icon: Newspaper },
  { id: 'documents', label: 'Documentos', icon: FileText },
  { id: 'celebrations', label: 'Festejos', icon: Cake },
  { id: 'admin', label: 'Panel RRHH', icon: Settings },
] as const;

interface Props {
  session: Session;
  data: HRData;
  tab: Tab;
  onTab: (tab: Tab) => void;
  onOpenItem: (n: AppNotification) => void;
  search: string;
  onSearch: (text: string) => void;
  userName: string;
  onEditName: () => void;
  onChangePassword?: () => void;
  onLogout: () => void;
  children: ReactNode;
}

/** Cierra un menú al tocar afuera o con Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', click);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', click);
      document.removeEventListener('keydown', key);
    };
  });
  return ref;
}

function Notifications({ data, isAdmin, onOpenItem }: { data: HRData; isAdmin: boolean; onOpenItem: Props['onOpenItem'] }) {
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState(noticePermission);
  const ref = useDismiss(open, () => setOpen(false));
  const items = data.notifications;
  const unread = items.filter((n) => !n.read).length;

  return (
    <div ref={ref} className="relative">
      <IconButton
        label={unread ? `Avisos, ${unread} sin leer` : 'Avisos'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-clay px-1 text-[11px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </IconButton>
      {open && (
        <div className="fixed inset-x-3 top-16 z-50 flex max-h-[75dvh] flex-col overflow-hidden rounded-xl border border-line bg-white shadow-xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-96">
          <div className="flex min-h-12 items-center justify-between border-b border-line px-4">
            <h2 className="font-semibold">Avisos</h2>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => data.markRead(items.map((n) => n.id))}
                className="py-2 text-xs font-semibold text-brand hover:underline"
              >
                Marcar todo como leído
              </button>
            )}
          </div>
          <ul className="overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-600">No hay avisos.</li>}
            {items.map((n) => (
              <li key={n.id} className="flex items-start border-b border-line last:border-0">
                <button
                  type="button"
                  onClick={() => {
                    data.markRead([n.id]);
                    onOpenItem(n);
                    setOpen(false);
                  }}
                  className="min-w-0 flex-1 px-4 py-3 text-left hover:bg-canvas"
                >
                  <span className="flex items-start gap-2">
                    {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-clay" aria-label="Sin leer" />}
                    <span className={cx('text-sm', n.read ? 'text-slate-700' : 'font-semibold')}>{n.title}</span>
                  </span>
                  <span className="mt-0.5 line-clamp-2 text-xs text-slate-600">{n.message}</span>
                  <span className="mt-1 block text-xs text-slate-500">{n.date}</span>
                </button>
                <IconButton
                  label={isAdmin ? 'Eliminar aviso para todos' : 'Quitar aviso'}
                  onClick={() => data.dismissNotification(n.id)}
                  className="mt-1.5 mr-1"
                >
                  {isAdmin ? <Trash2 className="size-4" /> : <X className="size-4" />}
                </IconButton>
              </li>
            ))}
          </ul>
          {permission === 'default' && (
            <div className="border-t border-line bg-canvas px-4 py-3 text-xs text-slate-700">
              <button
                type="button"
                onClick={async () => setPermission(await askNoticePermission())}
                className="font-semibold text-brand hover:underline"
              >
                Mostrar avisos en este dispositivo
              </button>
              <p className="mt-0.5">Aparecen mientras el portal esté abierto, aunque uses otra ventana.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Account({ place, userName, onEditName, onChangePassword, onLogout }: { place: string } & Pick<Props, 'userName' | 'onEditName' | 'onChangePassword' | 'onLogout'>) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const item = 'flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-sm hover:bg-canvas';
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label="Mi cuenta"
        onClick={() => setOpen(!open)}
        className="flex size-10 items-center justify-center rounded-full bg-brand text-sm font-bold text-white hover:bg-ink"
      >
        {userName.trim() ? userName.trim()[0].toUpperCase() : <User className="size-5" />}
      </button>
      {open && (
        <div className="absolute top-12 right-0 z-50 w-64 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold">{userName || 'Sin nombre cargado'}</p>
            <p className="truncate text-xs text-slate-600">{place}</p>
          </div>
          <button type="button" className={item} onClick={() => (setOpen(false), onEditName())}>
            <User className="size-4" /> {userName ? 'Cambiar mi nombre' : 'Cargar mi nombre'}
          </button>
          {onChangePassword && (
            <button type="button" className={item} onClick={() => (setOpen(false), onChangePassword())}>
              <KeyRound className="size-4" /> Cambiar contraseña
            </button>
          )}
          <button type="button" className={item} onClick={onLogout}>
            <LogOut className="size-4" /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}

export function Layout({ session, data, tab, onTab, onOpenItem, search, onSearch, userName, onEditName, onChangePassword, onLogout, children }: Props) {
  const isAdmin = session.role === 'admin';
  const place = session.role === 'admin' ? 'Recursos Humanos' : session.branch;
  const tabs = TABS.filter((t) => t.id !== 'admin' || isAdmin);

  return (
    <div className="min-h-dvh md:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-ink text-white md:flex">
        <button type="button" onClick={() => onTab('feed')} className="px-6 pt-7 pb-8 text-left">
          <span className="block text-xl font-extrabold tracking-[0.18em]">SOLMAR</span>
          <span className="text-xs text-teal-300">Portal interno</span>
        </button>
        <nav aria-label="Secciones" className="flex flex-col gap-1 px-3">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => onTab(id)}
              className={cx(
                'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                tab === id ? 'bg-white text-ink' : 'text-teal-100 hover:bg-white/10'
              )}
            >
              <Icon className="size-5" /> {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/10 px-6 py-5">
          <p className="text-xs text-teal-300">{isAdmin ? 'Ingresaste como' : 'Sucursal'}</p>
          <p className="text-sm font-semibold">{place}</p>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
          <div className="mr-1 md:hidden">
            <p className="text-sm leading-tight font-extrabold tracking-[0.14em]">SOLMAR</p>
            <p className="max-w-24 truncate text-xs leading-tight text-slate-600">{place.replace('Solmar ', '')}</p>
          </div>
          <div className="relative min-w-0 flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              aria-label="Buscar en el portal"
              placeholder="Buscar"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              className="h-10 w-full rounded-lg border border-line bg-canvas pr-3 pl-9 text-sm placeholder:text-slate-500 focus:bg-white focus:outline-2 focus:outline-teal-600"
            />
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Notifications data={data} isAdmin={isAdmin} onOpenItem={onOpenItem} />
            <Account place={place} userName={userName} onEditName={onEditName} onChangePassword={onChangePassword} onLogout={onLogout} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 md:pb-12">{children}</div>

      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => onTab(id)}
            className={cx(
              'flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs',
              tab === id ? 'font-bold text-brand' : 'font-medium text-slate-600'
            )}
          >
            <Icon className="size-5" strokeWidth={tab === id ? 2.4 : 1.8} /> {label.replace('Panel ', '')}
          </button>
        ))}
      </nav>
    </div>
  );
}
