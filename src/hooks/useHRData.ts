import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { backend } from '#backend';
import { UserError, type CollectionName, type Collections, type Session } from '../backend/types';
import {
  DEFAULT_COMPANY,
  type Announcement,
  type AppNotification,
  type CelebrationItem,
  type CompanyInfo,
  type DocumentItem,
} from '../types';
import { showNotice } from '../services/deviceNotifications';
import { getCelebrationCountdown } from '../utils/celebrationUtils';
import { createdMs, nowStamp, relativeTime, todayISO } from '../utils/dates';
import { readStore, writeStore } from '../utils/storage';

const KEYS = { likes: 'solmar_likes', read: 'solmar_read', hidden: 'solmar_hidden', birthday: 'solmar_birthday_day' };

/** Los avisos viejos no se muestran: en un dispositivo nuevo aparecerían todos como sin leer. */
const NOTICE_DAYS = 30;

const newestFirst = <T extends { id: string; createdAt?: number }>(items: T[]) =>
  [...items].sort((a, b) => createdMs(b) - createdMs(a));

const errorText = (error: unknown, fallback: string) => {
  if (error instanceof UserError) return error.message;
  if ((error as { code?: string })?.code === 'permission-denied') {
    return 'No tenés permiso para hacer eso. Si tu sesión es vieja, volvé a ingresar.';
  }
  return fallback;
};

/** Conjunto de ids recordado en este dispositivo. */
function useStoredSet(key: string) {
  const [ids, setIds] = useState<string[]>(() => readStore<string[]>(key, []));
  const update = useCallback(
    (change: (prev: string[]) => string[]) =>
      setIds((prev) => {
        const next = change(prev).slice(-500);
        writeStore(key, next);
        return next;
      }),
    [key]
  );
  return [ids, update] as const;
}

function useCollection<K extends CollectionName>(name: K, session: Session) {
  const [items, setItems] = useState<Collections[K][] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setItems(null);
    setFailed(false);
    return backend.subscribe(
      name,
      session,
      (next) => {
        setItems(next);
        setFailed(false);
      },
      () => setFailed(true)
    );
  }, [name, session]);
  return { items, failed };
}

export type DocumentDraft = Partial<DocumentItem> & { id?: string };

export function useHRData(session: Session, notify: (text: string, kind?: 'ok' | 'error') => void) {
  const isAdmin = session.role === 'admin';
  const [company, setCompany] = useState<CompanyInfo>(DEFAULT_COMPANY);
  const rawAnnouncements = useCollection('announcements', session);
  const rawDocuments = useCollection('documents', session);
  const rawCelebrations = useCollection('celebrations', session);
  const rawNotifications = useCollection('notifications', session);

  const [liked, setLiked] = useStoredSet(KEYS.likes);
  const [read, setRead] = useStoredSet(KEYS.read);
  const [hidden, setHidden] = useStoredSet(KEYS.hidden);

  useEffect(() => backend.subscribeCompany((info) => setCompany({ ...DEFAULT_COMPANY, ...info })), [session]);

  const announcements = useMemo(
    () =>
      newestFirst(rawAnnouncements.items ?? []).map((a) => ({
        ...a,
        likes: a.likes ?? 0,
        comments: a.comments ?? [],
        likedBySession: liked.includes(a.id),
      })),
    [rawAnnouncements.items, liked]
  );
  const documents = useMemo(() => newestFirst(rawDocuments.items ?? []), [rawDocuments.items]);
  const celebrations = useMemo(
    () =>
      (rawCelebrations.items ?? []).map((c) => ({
        ...c,
        greetings: [...(c.greetings ?? [])].sort((a, b) => b.date.localeCompare(a.date)),
      })),
    [rawCelebrations.items]
  );
  const notifications = useMemo(
    () =>
      newestFirst(rawNotifications.items ?? [])
        .filter((n) => !hidden.includes(n.id) && Date.now() - createdMs(n) < NOTICE_DAYS * 86400000)
        .map((n) => ({ ...n, read: read.includes(n.id), date: relativeTime(createdMs(n)) })),
    [rawNotifications.items, read, hidden]
  );

  // Aviso del navegador cuando llega un comunicado nuevo con el portal abierto.
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    known.current = null;
  }, [session]);
  useEffect(() => {
    const items = rawAnnouncements.items;
    if (!items) return;
    if (known.current && !isAdmin) {
      for (const a of items) {
        if (!known.current.has(a.id)) {
          void showNotice(a.title, a.content.slice(0, 110), `/?announcement=${a.id}`, a.id);
        }
      }
    }
    known.current = new Set(items.map((a) => a.id));
  }, [rawAnnouncements.items, isAdmin]);

  // Un aviso por día con los cumpleaños de hoy.
  useEffect(() => {
    const today = todayISO();
    if (!rawCelebrations.items || readStore(KEYS.birthday, '') === today) return;
    const names = rawCelebrations.items
      .filter((c) => c.type === 'birthday' && getCelebrationCountdown(c.date)?.isToday)
      .map((c) => c.employeeName);
    if (names.length === 0) return;
    writeStore(KEYS.birthday, today);
    void showNotice(
      `Hoy cumple${names.length > 1 ? 'n' : ''} años ${names.join(', ')}`,
      'Entrá al portal y dejale tu saludo.',
      '/?tab=celebrations',
      `cumple-${today}`
    );
  }, [rawCelebrations.items]);

  /** Ejecuta un cambio y avisa si salió mal. Devuelve si se guardó. */
  const run = async (action: () => Promise<unknown>, failText: string, okText?: string) => {
    try {
      await action();
      if (okText) notify(okText);
      return true;
    } catch (error) {
      console.warn(failText, error);
      notify(errorText(error, failText), 'error');
      return false;
    }
  };

  const publishNotice = (n: Omit<AppNotification, 'id' | 'date' | 'read'>) => {
    const createdAt = Date.now();
    return backend.save('notifications', { ...n, id: `not-${createdAt}`, createdAt, date: todayISO() });
  };

  const removeWithNotices = async (name: CollectionName, id: string) => {
    await backend.remove(name, id);
    const related = (rawNotifications.items ?? []).filter((n) => n.itemId === id);
    await Promise.all(related.map((n) => backend.remove('notifications', n.id)));
  };

  return {
    company,
    announcements,
    documents,
    celebrations,
    notifications,
    loading: {
      announcements: !rawAnnouncements.items && !rawAnnouncements.failed,
      documents: !rawDocuments.items && !rawDocuments.failed,
      celebrations: !rawCelebrations.items && !rawCelebrations.failed,
    },
    failed: {
      announcements: rawAnnouncements.failed,
      documents: rawDocuments.failed,
      celebrations: rawCelebrations.failed,
    },

    saveCompany: (info: CompanyInfo) =>
      run(() => backend.saveCompany(info), 'No se pudieron guardar los datos.', 'Datos guardados'),

    toggleLike: (id: string) => {
      const had = liked.includes(id);
      const flip = (undo: boolean) =>
        setLiked((prev) => (had !== undo ? prev.filter((x) => x !== id) : [...prev, id]));
      flip(false);
      void run(() => backend.like(id, had ? -1 : 1), 'No se pudo registrar tu reacción.').then(
        (ok) => ok || flip(true)
      );
    },

    addComment: (id: string, text: string, authorName: string) =>
      run(
        () =>
          backend.comment(id, {
            id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            authorName: authorName.slice(0, 120),
            text: text.trim().slice(0, 1000),
            date: nowStamp(),
          }),
        'No se pudo publicar el comentario.'
      ),

    saveAnnouncement: (data: Partial<Announcement> & { id?: string }) =>
      run(
        async () => {
          if (data.id) {
            await backend.save('announcements', { ...data, id: data.id });
            // El aviso acompaña los cambios de título, texto y sucursal.
            const related = (rawNotifications.items ?? []).filter((n) => n.itemId === data.id);
            await Promise.all(
              related.map((n) =>
                backend.save('notifications', {
                  id: n.id,
                  title: data.title ?? n.title,
                  message: data.content?.slice(0, 120) ?? n.message,
                  targetBranch: data.targetBranch ?? n.targetBranch,
                })
              )
            );
            return;
          }
          const createdAt = Date.now();
          const item = {
            ...data,
            id: `ann-${createdAt}`,
            createdAt,
            date: todayISO(),
            likes: 0,
            comments: [],
            targetBranch: data.targetBranch ?? 'Todas',
          };
          await backend.save('announcements', item);
          await publishNotice({
            itemId: item.id,
            title: data.title ?? 'Nuevo comunicado',
            message: (data.content ?? '').slice(0, 120),
            type: 'announcement',
            linkTab: 'feed',
            targetBranch: item.targetBranch,
          });
        },
        'No se pudo guardar el comunicado.',
        data.id ? 'Comunicado actualizado' : 'Comunicado publicado'
      ),

    deleteAnnouncement: (id: string) =>
      run(() => removeWithNotices('announcements', id), 'No se pudo eliminar.', 'Comunicado eliminado'),

    saveDocument: (data: DocumentDraft, file: File | null, onProgress: (f: number) => void) =>
      run(
        async () => {
          const createdAt = Date.now();
          const id = data.id || `doc-${createdAt}`;
          const previous = documents.find((d) => d.id === id);
          const item: DocumentDraft & { id: string } = {
            ...data,
            id,
            targetBranch: data.targetBranch ?? 'Todas',
            updatedDate: todayISO(),
          };
          if (!data.id) Object.assign(item, { createdAt, downloadCount: 0 });
          if (file) {
            item.fileParts = await backend.uploadFile(id, file, onProgress);
            if (previous) Object.assign(item, { fileData: undefined, fileUrl: undefined });
          }
          await backend.save('documents', item);
          if (file && previous?.fileParts) await backend.removeFile(id, previous.fileParts);
          if (!data.id) {
            await publishNotice({
              itemId: id,
              title: `Nuevo documento: ${data.title}`,
              message: data.description ?? '',
              type: 'document',
              linkTab: 'documents',
              targetBranch: item.targetBranch,
            });
          }
        },
        'No se pudo guardar el documento.',
        data.id ? 'Documento actualizado' : 'Documento publicado'
      ),

    deleteDocument: (id: string) =>
      run(() => removeWithNotices('documents', id), 'No se pudo eliminar.', 'Documento eliminado'),

    openDocument: async (item: DocumentItem) => {
      const TYPES = {
        PDF: 'application/pdf',
        DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        XLSX: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
      const blob = await backend.loadFile(item);
      return URL.createObjectURL(new Blob([blob], { type: TYPES[item.fileType] ?? 'application/octet-stream' }));
    },

    countDownload: (id: string) => void backend.countDownload(id).catch(() => {}),
    describeError: errorText,

    saveCelebration: (data: Partial<CelebrationItem> & { id?: string }) =>
      run(
        async () => {
          if (data.id) {
            // Los saludos los cargan las sucursales: editar no debe pisarlos.
            const { greetingsCount: _c, greetings: _g, ...changes } = data;
            await backend.save('celebrations', { ...changes, id: data.id });
            return;
          }
          const createdAt = Date.now();
          const item = { ...data, id: `cel-${createdAt}`, createdAt, greetingsCount: 0, greetings: [] };
          await backend.save('celebrations', item);
          await publishNotice({
            itemId: item.id,
            title: `Festejo agregado: ${data.employeeName}`,
            message: `${data.type === 'birthday' ? 'Cumpleaños' : 'Aniversario'}: ${data.date}`,
            type: 'celebration',
            linkTab: 'celebrations',
            targetBranch: 'Todas',
          });
        },
        'No se pudo guardar el festejo.',
        data.id ? 'Festejo actualizado' : 'Festejo agregado'
      ),

    deleteCelebration: (id: string) =>
      run(() => removeWithNotices('celebrations', id), 'No se pudo eliminar.', 'Festejo eliminado'),

    sendGreeting: (id: string, greeting?: { authorName: string; branch?: string; message?: string }) => {
      const type = celebrations.find((c) => c.id === id)?.type;
      return run(
        () =>
          backend.greet(id, {
            id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            authorName: (greeting?.authorName.trim() || (isAdmin ? 'RRHH SOLMAR' : 'Colaborador')).slice(0, 120),
            branch: session.role === 'branch' ? session.branch : 'RRHH',
            message: (
              greeting?.message?.trim() || (type === 'anniversary' ? '¡Feliz aniversario!' : '¡Muy feliz cumpleaños!')
            ).slice(0, 1000),
            date: nowStamp(),
          }),
        'No se pudo enviar el saludo.',
        'Saludo enviado'
      );
    },

    markRead: (ids: string[]) => setRead((prev) => [...prev, ...ids.filter((id) => !prev.includes(id))]),
    /** RRHH la elimina para todos; una sucursal solo la oculta en su dispositivo. */
    dismissNotification: (id: string) =>
      isAdmin
        ? void run(() => backend.remove('notifications', id), 'No se pudo eliminar el aviso.')
        : setHidden((prev) => [...prev, id]),
  };
}

export type HRData = ReturnType<typeof useHRData>;
