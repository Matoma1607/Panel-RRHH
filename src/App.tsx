import { useCallback, useEffect, useState } from 'react';
import { backend } from '#backend';
import type { Session } from './backend/types';
import { AdminDashboard } from './components/AdminDashboard';
import { AnnouncementFeed } from './components/AnnouncementFeed';
import { CelebrationsView } from './components/CelebrationsView';
import { DocumentsView } from './components/DocumentsView';
import { Layout, type Tab } from './components/Layout';
import { LoginScreen } from './components/LoginScreen';
import { AnnouncementEditorModal } from './components/modals/AnnouncementEditorModal';
import { CelebrationEditorModal } from './components/modals/CelebrationEditorModal';
import { DocumentEditorModal } from './components/modals/DocumentEditorModal';
import { PasswordModal } from './components/modals/PasswordModal';
import { UserProfileModal } from './components/modals/UserProfileModal';
import { RightRail } from './components/RightRail';
import { Button, Dialog, Toast, type ToastData } from './components/ui';
import { useHRData } from './hooks/useHRData';
import { useSession } from './hooks/useSession';
import { registerServiceWorker } from './services/deviceNotifications';
import {
  parseBranchFromQuery,
  type Announcement,
  type BranchName,
  type CelebrationItem,
  type DocumentItem,
} from './types';

const params = new URLSearchParams(location.search);
const linkedBranch = parseBranchFromQuery(params.get('sucursal') ?? params.get('branch') ?? params.get('sede'));

/** Sección y elemento a los que apunta un enlace compartido. */
const linkedPlace = (): { tab: Tab; id: string | null } => {
  const announcement = params.get('announcement') ?? location.hash.match(/^#announcement-(.+)/)?.[1];
  const doc = params.get('document') ?? location.hash.match(/^#document-(.+)/)?.[1];
  if (announcement) return { tab: 'feed', id: announcement };
  if (doc) return { tab: 'documents', id: doc };
  if (params.get('tab') === 'celebrations' || location.hash === '#festejos') return { tab: 'celebrations', id: null };
  return { tab: 'feed', id: null };
};

const readName = () => {
  try {
    return localStorage.getItem('solmar_user_name') ?? '';
  } catch {
    return '';
  }
};

export default function App() {
  const session = useSession();
  useEffect(registerServiceWorker, []);

  if (session === undefined) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ink" role="status" aria-label="Abriendo el portal">
        <span className="animate-pulse text-2xl font-extrabold tracking-[0.18em] text-white">SOLMAR</span>
      </div>
    );
  }
  if (!session) return <LoginScreen initialBranch={linkedBranch} />;
  return <Portal key={session.role === 'admin' ? 'admin' : session.branch} session={session} />;
}

/** null = cerrado; {} = crear; con id = editar */
type Editing<T> = { item: T | null; branch?: BranchName } | null;
type Deleting = { title: string; confirm: () => Promise<boolean> } | null;

function Portal({ session }: { session: Session }) {
  const isAdmin = session.role === 'admin';
  const branch = session.role === 'branch' ? session.branch : undefined;

  const [toast, setToast] = useState<ToastData | null>(null);
  const notify = useCallback((text: string, kind: 'ok' | 'error' = 'ok') => setToast({ id: Date.now(), text, kind }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.kind === 'ok' ? 3500 : 8000);
    return () => clearTimeout(timer);
  }, [toast]);

  const data = useHRData(session, notify);
  const [place, setPlace] = useState(linkedPlace);
  const [search, setSearch] = useState('');
  const [userName, setUserName] = useState(readName);
  const [nameOpen, setNameOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [announcement, setAnnouncement] = useState<Editing<Announcement>>(null);
  const [doc, setDoc] = useState<Editing<DocumentItem>>(null);
  const [celebration, setCelebration] = useState<Editing<CelebrationItem>>(null);
  const [deleting, setDeleting] = useState<Deleting>(null);

  const go = (tab: Tab, id: string | null = null) => {
    setPlace({ tab, id });
    if (!id) window.scrollTo({ top: 0 });
  };

  const saveName = (name: string) => {
    const clean = name.trim().slice(0, 60);
    setUserName(clean);
    try {
      localStorage.setItem('solmar_user_name', clean);
    } catch {
      // Sin almacenamiento, el nombre dura lo que dure la pestaña.
    }
  };

  const comment = (id: string, text: string, name = userName) =>
    data.addComment(id, text, isAdmin ? 'RRHH SOLMAR' : `${name || 'Colaborador'} (${branch})`);

  const askDelete = (title: string, confirm: () => Promise<boolean>) => setDeleting({ title, confirm });
  const deleteAnnouncement = (a: Announcement) => askDelete(a.title, () => data.deleteAnnouncement(a.id));

  return (
    <>
      <Layout
        session={session}
        data={data}
        tab={place.tab}
        onTab={(tab) => go(tab)}
        onOpenItem={(n) => go(n.linkTab ?? 'feed', n.type === 'celebration' ? null : (n.itemId ?? null))}
        search={search}
        onSearch={(text) => {
          setSearch(text);
          if (place.tab === 'admin') go('feed');
        }}
        userName={userName}
        onEditName={() => setNameOpen(true)}
        onChangePassword={isAdmin ? () => setPasswordOpen(true) : undefined}
        onLogout={() => void backend.logout()}
      >
        <div className={place.tab === 'feed' ? 'grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]' : ''}>
          <main className="min-w-0">
            {place.tab === 'feed' && (
              <AnnouncementFeed
                announcements={data.announcements}
                loading={data.loading.announcements}
                failed={data.failed.announcements}
                isAdmin={isAdmin}
                search={search}
                highlightedId={place.id}
                userName={userName}
                onSaveName={saveName}
                onLike={data.toggleLike}
                onComment={comment}
                onNew={() => setAnnouncement({ item: null })}
                onEdit={(item) => setAnnouncement({ item })}
                onDelete={deleteAnnouncement}
              />
            )}
            {place.tab === 'documents' && (
              <DocumentsView
                documents={data.documents}
                loading={data.loading.documents}
                failed={data.failed.documents}
                isAdmin={isAdmin}
                search={search}
                highlightedId={place.id}
                onOpen={data.openDocument}
                describeError={data.describeError}
                onDownloaded={data.countDownload}
                onNew={() => setDoc({ item: null })}
                onEdit={(item) => setDoc({ item })}
                onDelete={(d) => askDelete(d.title, () => data.deleteDocument(d.id))}
                notify={notify}
              />
            )}
            {place.tab === 'celebrations' && (
              <CelebrationsView
                celebrations={data.celebrations}
                loading={data.loading.celebrations}
                failed={data.failed.celebrations}
                canPublish={isAdmin}
                onSendGreeting={data.sendGreeting}
                onNewCelebration={() => setCelebration({ item: null })}
                onEditCelebration={(item) => setCelebration({ item })}
                onDeleteCelebration={data.deleteCelebration}
                globalSearch={search}
                setGlobalSearch={setSearch}
                userName={userName}
                onSaveUserName={saveName}
                userBranch={branch}
              />
            )}
            {place.tab === 'admin' && isAdmin && (
              <AdminDashboard
                companyInfo={data.company}
                announcements={data.announcements}
                documents={data.documents}
                celebrations={data.celebrations}
                onUpdateCompanyInfo={data.saveCompany}
                onNavigateTab={(tab) => go(tab as Tab)}
                onNewAnnouncement={() => setAnnouncement({ item: null })}
                onEditAnnouncement={(item) => setAnnouncement({ item })}
                onDeleteAnnouncement={deleteAnnouncement}
                onAddComment={comment}
                onNewDocument={(target) => setDoc({ item: null, branch: target })}
                onNewCelebration={() => setCelebration({ item: null })}
              />
            )}
          </main>
          {place.tab === 'feed' && (
            <RightRail
              celebrations={data.celebrations}
              documents={data.documents}
              email={data.company.contactHrEmail}
              onCelebrations={() => go('celebrations')}
              onDocument={(id) => go('documents', id)}
            />
          )}
        </div>
      </Layout>

      <AnnouncementEditorModal
        isOpen={!!announcement}
        onClose={() => setAnnouncement(null)}
        onSave={data.saveAnnouncement}
        editingAnnouncement={announcement?.item ?? null}
      />
      <DocumentEditorModal
        isOpen={!!doc}
        onClose={() => setDoc(null)}
        onSave={data.saveDocument}
        editingDocument={doc?.item ?? null}
        defaultBranch={doc?.branch}
      />
      <CelebrationEditorModal
        isOpen={!!celebration}
        onClose={() => setCelebration(null)}
        onSave={data.saveCelebration}
        editingCelebration={celebration?.item ?? null}
      />
      {nameOpen && <UserProfileModal currentName={userName} onClose={() => setNameOpen(false)} onSaveName={saveName} />}

      {passwordOpen && session.role === 'admin' && (
        <PasswordModal email={session.email} onClose={() => setPasswordOpen(false)} onChanged={() => notify('Contraseña actualizada')} />
      )}
      {deleting && (
        <Dialog title={`¿Eliminar “${deleting.title}”?`} onClose={() => setDeleting(null)}>
          <p className="text-sm text-slate-600">Deja de verse en todas las sucursales y no se puede recuperar.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                void deleting.confirm();
                setDeleting(null);
              }}
            >
              Eliminar
            </Button>
          </div>
        </Dialog>
      )}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
