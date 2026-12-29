import { useEffect, useState } from 'react';
import { Download, Eye, FileSpreadsheet, FileText, MapPin, Pencil, Plus, Share2, Trash2 } from 'lucide-react';
import { hasFile, type BranchName, type DocumentItem } from '../types';
import { formatDate } from '../utils/dates';
import { BranchFilter, FilterChips, visibleFor } from './AnnouncementFeed';
import { ShareModal } from './modals/ShareModal';
import { Button, Card, cx, Dialog, EmptyState, IconButton, LoadError, Skeleton } from './ui';

const CATEGORIES = ['Todos', 'Reglamentos', 'Políticas', 'Formularios', 'Guías', 'Beneficios', 'General'] as const;

const FILE_STYLE = {
  PDF: 'bg-red-50 text-red-700',
  DOCX: 'bg-blue-50 text-blue-700',
  XLSX: 'bg-green-50 text-green-800',
};

interface Props {
  documents: DocumentItem[];
  loading: boolean;
  failed: boolean;
  isAdmin: boolean;
  search: string;
  highlightedId: string | null;
  onOpen: (d: DocumentItem) => Promise<string>;
  describeError: (error: unknown, fallback: string) => string;
  onDownloaded: (id: string) => void;
  onNew: () => void;
  onEdit: (d: DocumentItem) => void;
  onDelete: (d: DocumentItem) => void;
  notify: (text: string, kind?: 'ok' | 'error') => void;
}

function Preview({ item, busy, onDownload, onClose, onOpen, describeError }: {
  item: DocumentItem;
  busy: boolean;
  onDownload: () => void;
  onClose: () => void;
} & Pick<Props, 'onOpen' | 'describeError'>) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const showPdf = item.fileType === 'PDF' && hasFile(item);

  useEffect(() => {
    if (!showPdf) return;
    let current = '';
    let active = true;
    onOpen(item)
      .then((u) => (active ? setUrl((current = u)) : URL.revokeObjectURL(u)))
      .catch((e) => active && setError(describeError(e, 'No se pudo abrir el archivo.')));
    return () => {
      active = false;
      if (current) URL.revokeObjectURL(current);
    };
    // Se vuelve a cargar solo si cambia el documento abierto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  return (
    <Dialog title={item.title} onClose={onClose} wide>
      <p className="text-sm text-slate-600">
        {item.category}, {item.fileType} de {item.fileSize}. Actualizado el {formatDate(item.updatedDate)}.
      </p>
      <p className="mt-3 text-sm">{item.description}</p>
      {item.contentSnippet && item.contentSnippet !== item.description && (
        <p className="mt-3 rounded-lg bg-canvas p-4 text-sm whitespace-pre-line">{item.contentSnippet}</p>
      )}
      {showPdf && (
        <div className="mt-4 flex h-[55dvh] items-center justify-center overflow-hidden rounded-lg border border-line bg-canvas text-sm text-slate-600">
          {error || (url ? <iframe src={url} title={item.title} className="size-full" /> : 'Abriendo el archivo…')}
        </div>
      )}
      <div className="mt-5 flex justify-end">
        {hasFile(item) ? (
          <Button onClick={onDownload} disabled={busy}>
            <Download className="size-4" /> {busy ? 'Descargando…' : 'Descargar'}
          </Button>
        ) : (
          <p className="text-sm text-slate-600">Este documento no tiene un archivo adjunto.</p>
        )}
      </div>
    </Dialog>
  );
}

export function DocumentsView(props: Props) {
  const { documents, loading, failed, isAdmin, search, highlightedId, onOpen, onDownloaded, describeError, notify } = props;
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Todos');
  const [branch, setBranch] = useState<'Todas' | BranchName>('Todas');
  const [previewId, setPreviewId] = useState<string | null>(highlightedId);
  const [sharing, setSharing] = useState<DocumentItem | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => setPreviewId(highlightedId), [highlightedId]);

  const q = search.trim().toLowerCase();
  const items = documents.filter(
    (d) =>
      visibleFor(d.targetBranch, branch) &&
      (category === 'Todos' || d.category === category) &&
      (!q || `${d.title} ${d.description} ${d.category}`.toLowerCase().includes(q))
  );
  const preview = documents.find((d) => d.id === previewId);

  const download = async (d: DocumentItem) => {
    setDownloading(d.id);
    try {
      const url = await onOpen(d);
      const link = document.createElement('a');
      link.href = url;
      link.download = d.fileName || d.title;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      onDownloaded(d.id);
    } catch (error) {
      notify(describeError(error, 'No se pudo descargar el archivo.'), 'error');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold sm:text-3xl">Documentos</h1>
          <p className="mt-1 text-sm text-slate-600">Reglamentos, formularios y guías para consultar o descargar.</p>
        </div>
        {isAdmin && (
          <Button onClick={props.onNew}>
            <Plus className="size-4" /> Subir documento
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips options={CATEGORIES} value={category} onChange={setCategory} />
        {isAdmin && <BranchFilter value={branch} onChange={setBranch} />}
      </div>

      {loading ? (
        <Skeleton label="Cargando documentos" />
      ) : failed ? (
        <LoadError />
      ) : items.length === 0 ? (
        <EmptyState
          title={q ? `No hay documentos con “${search.trim()}”` : 'No hay documentos en esta categoría'}
          text={q ? 'Probá con otra palabra o borrá la búsqueda.' : 'Elegí otra categoría para ver el resto.'}
        />
      ) : (
        <Card className="divide-y divide-line">
          {items.map((d) => {
            const Icon = d.fileType === 'XLSX' ? FileSpreadsheet : FileText;
            return (
              <div key={d.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
                <button type="button" onClick={() => setPreviewId(d.id)} className="group flex min-w-0 flex-1 items-start gap-4 text-left">
                  <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-lg', FILE_STYLE[d.fileType] ?? FILE_STYLE.PDF)}>
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold break-words group-hover:underline">{d.title}</span>
                    <span className="mt-0.5 line-clamp-2 text-sm text-slate-600">{d.description}</span>
                    <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span>{d.category}</span>
                      <span>{d.fileSize}</span>
                      <span>{formatDate(d.updatedDate)}</span>
                      {d.targetBranch && d.targetBranch !== 'Todas' && (
                        <span className="inline-flex items-center gap-1 font-medium text-ink">
                          <MapPin className="size-3.5" /> {d.targetBranch}
                        </span>
                      )}
                      {isAdmin && <span>{d.downloadCount} descargas</span>}
                    </span>
                  </span>
                </button>
                <div className="flex items-center justify-end gap-1">
                  {isAdmin && (
                    <>
                      <IconButton label="Editar documento" onClick={() => props.onEdit(d)}>
                        <Pencil className="size-4" />
                      </IconButton>
                      <IconButton label="Eliminar documento" onClick={() => props.onDelete(d)} className="hover:text-red-700">
                        <Trash2 className="size-4" />
                      </IconButton>
                    </>
                  )}
                  <IconButton label="Compartir" onClick={() => setSharing(d)}>
                    <Share2 className="size-4" />
                  </IconButton>
                  {hasFile(d) ? (
                    <Button variant="secondary" disabled={downloading === d.id} onClick={() => void download(d)}>
                      <Download className="size-4" /> {downloading === d.id ? 'Descargando…' : 'Descargar'}
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={() => setPreviewId(d.id)}>
                      <Eye className="size-4" /> Ver
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {preview && (
        <Preview
          key={preview.id}
          item={preview}
          busy={downloading === preview.id}
          onDownload={() => void download(preview)}
          onClose={() => setPreviewId(null)}
          onOpen={onOpen}
          describeError={describeError}
        />
      )}
      <ShareModal isOpen={!!sharing} onClose={() => setSharing(null)} item={sharing} type="document" />
    </section>
  );
}
