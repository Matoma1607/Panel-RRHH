import React, { useState, useEffect, useRef } from 'react';
import { useEscape } from '../../hooks/useEscape';
import { DocumentItem, DocumentCategory, BranchName, ALL_BRANCHES, hasFile } from '../../types';
import { X, Upload, CheckCircle2, Paperclip, FolderOpen, Building2, Lock, Globe } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    data: Partial<DocumentItem> & { id?: string },
    file: File | null,
    onProgress: (fraction: number) => void
  ) => Promise<boolean>;
  editingDocument?: DocumentItem | null;
  defaultBranch?: BranchName;
}

const CATEGORIES: DocumentCategory[] = ['Reglamentos', 'Políticas', 'Formularios', 'Guías', 'General', 'Beneficios'];
const MAX_MB = 10;

export const DocumentEditorModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSave,
  editingDocument,
  defaultBranch,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Políticas');
  const [targetBranch, setTargetBranch] = useState<'Todas' | BranchName>('Todas');
  const [description, setDescription] = useState('');
  const [fileType, setFileType] = useState<'PDF' | 'DOCX' | 'XLSX'>('PDF');
  const [fileSize, setFileSize] = useState('');
  const [contentSnippet, setContentSnippet] = useState('');
  
  // Real file upload state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Global drag-and-drop prevention to avoid browser opening PDF in full tab
  useEffect(() => {
    if (!isOpen) return;

    const preventDefaultWindowDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    window.addEventListener('dragover', preventDefaultWindowDrop, false);
    window.addEventListener('drop', preventDefaultWindowDrop, false);

    return () => {
      window.removeEventListener('dragover', preventDefaultWindowDrop, false);
      window.removeEventListener('drop', preventDefaultWindowDrop, false);
    };
  }, [isOpen]);

  useEffect(() => {
    if (editingDocument) {
      setTitle(editingDocument.title);
      setCategory(editingDocument.category);
      setTargetBranch(editingDocument.targetBranch || 'Todas');
      setDescription(editingDocument.description);
      setFileType(editingDocument.fileType);
      setFileSize(editingDocument.fileSize);
      setContentSnippet(editingDocument.contentSnippet || '');
      setUploadedFileName(hasFile(editingDocument) ? editingDocument.fileName || editingDocument.title : '');
      setUploadedFile(null);
    } else {
      setTitle('');
      setCategory('Políticas');
      setTargetBranch(defaultBranch ?? 'Todas');
      setDescription('');
      setFileType('PDF');
      setFileSize('');
      setContentSnippet('');
      setUploadedFile(null);
      setUploadedFileName('');
    }
    setFileError('');
    setProgress(null);
  }, [editingDocument, defaultBranch, isOpen]);

  useEscape(isOpen, onClose);
  if (!isOpen) return null;

  const processSelectedFile = (file: File) => {
    const type = file.name.match(/\.(pdf|docx|xlsx)$/i)?.[1].toUpperCase() as DocumentItem['fileType'] | undefined;
    if (!type) {
      setFileError('Ese formato no se admite. Subí un PDF, un Word (.docx) o un Excel (.xlsx).');
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setFileError(`El archivo pesa ${(file.size / 1048576).toFixed(1)} MB y el máximo es ${MAX_MB} MB. Probá comprimirlo.`);
      return;
    }
    setFileError('');
    setUploadedFile(file);
    setUploadedFileName(file.name);
    setFileType(type);
    setFileSize(file.size >= 1048576 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`);
    if (!title.trim()) setTitle(file.name.replace(/\.[^/.]+$/, ''));
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
    // Reset file input value so selecting the same file again triggers change
    if (e.target) {
      e.target.value = '';
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadedFileName) {
      setFileError('Elegí el archivo que querés publicar.');
      return;
    }
    const ext = `.${fileType.toLowerCase()}`;
    const name = title.trim();
    setProgress(0);
    const saved = await onSave(
      {
        id: editingDocument?.id,
        title: name.toLowerCase().endsWith(ext) ? name : name + ext,
        category,
        targetBranch,
        description: description.trim(),
        fileType,
        fileSize,
        contentSnippet: contentSnippet.trim(),
        fileName: uploadedFileName,
      },
      uploadedFile,
      setProgress
    );
    setProgress(null);
    if (saved) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div
        className="bg-white w-full max-w-xl rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 p-4 sm:p-6 relative max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 text-slate-500 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Cerrar modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4 sm:mb-5 pb-3 border-b border-slate-100 pr-8">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base sm:text-lg">
              {editingDocument ? 'Editar documento' : 'Subir documento'}
            </h3>
            <p className="text-xs sm:text-xs text-slate-500">
              PDF, Word o Excel de hasta 10 MB.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4 text-xs">
          
          {/* Branch Target Selector (Sucursal) */}
          <div className="bg-slate-50 p-3 sm:p-3.5 rounded-2xl border border-slate-200/90 space-y-2">
            <label className="block font-bold text-slate-800 flex flex-wrap items-center justify-between gap-1.5">
              <span className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-teal-700 shrink-0" />
                <span>¿Quién lo ve?</span>
              </span>
              {targetBranch === 'Todas' ? (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  <span>Todo el personal</span>
                </span>
              ) : (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-amber-700" />
                  <span>Exclusivo Sucursal</span>
                </span>
              )}
            </label>

            <select
              value={targetBranch}
              onChange={(e) => setTargetBranch(e.target.value as any)}
              className="w-full px-3 py-2.5 sm:py-2 bg-white border border-slate-300 rounded-xl text-slate-900 text-sm sm:text-xs font-semibold focus:outline-none focus:border-teal-700"
            >
              <option value="Todas">Todas las sucursales</option>
              {ALL_BRANCHES.map((b) => (
                <option key={b} value={b}>
                  Solo {b}
                </option>
              ))}
            </select>

            <p className="text-xs text-slate-500 leading-relaxed">
              {targetBranch === 'Todas' ? (
                <span>Lo ven y descargan todas las sucursales. No subas recibos ni datos personales: el código es compartido por todo el equipo.</span>
              ) : (
                <span className="text-amber-800 font-medium">
                  Solo lo ve la sucursal <strong>{targetBranch}</strong>.
                </span>
              )}
            </p>
          </div>

          {/* File Selector & Drag Area */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Archivo
            </label>
            
            <input
              id="document-file-input"
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.xlsx"
              onChange={handleFileInputChange}
              className="hidden"
            />

            <div
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`p-3.5 sm:p-4 border-2 border-dashed rounded-2xl transition-all flex flex-col items-center justify-center text-center ${
                isDragging
                  ? 'border-emerald-500 bg-emerald-50 scale-[0.99]'
                  : uploadedFileName
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : 'border-slate-300 bg-slate-50 hover:bg-slate-100/70 hover:border-slate-400'
              }`}
            >
              {uploadedFileName ? (
                <div className="w-full space-y-3">
                  <div className="flex items-center gap-3 w-full px-2.5 py-2 bg-white rounded-xl border border-emerald-200 shadow-xs">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                        {uploadedFileName}
                      </p>
                      <p className="text-xs text-emerald-700 font-medium">
                        {fileType}, {fileSize}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                      >
                        Cambiar
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 py-1.5 w-full flex flex-col items-center">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white shadow-xs border border-slate-200 text-brand flex items-center justify-center">
                    <FolderOpen className="w-5 h-5 sm:w-6 sm:h-6 text-brand" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-xs sm:text-sm">
                      Arrastrá el archivo o elegilo desde el equipo
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Formatos admitidos: <span className="font-medium text-slate-700">PDF, DOCX, XLSX</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 sm:py-2 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 shadow-xs transition-colors cursor-pointer"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-brand" />
                    <span>Elegir archivo</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {fileError && (
            <p role="alert" className="text-sm font-medium text-red-700">
              {fileError}
            </p>
          )}

          {/* Title input */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Título</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Procedimiento Operativo Sucursal 2026"
              className="w-full px-3 py-2.5 sm:py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-brand"
            />
          </div>

          {/* Category & Format */}
          <div className="grid gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2.5 sm:py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm sm:text-xs focus:outline-none focus:border-brand"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Description */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Descripción</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Qué contiene y para quién es"
              className="w-full px-3 py-2.5 sm:py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm sm:text-xs focus:outline-none focus:border-brand resize-y"
            />
          </div>

          {/* Content / Snippet for reading preview */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
              <span>Resumen para leer en pantalla (opcional)</span>
            </label>
            <textarea
              rows={3}
              value={contentSnippet}
              onChange={(e) => setContentSnippet(e.target.value)}
              placeholder="Los puntos principales, para quien no abra el archivo"
              className="w-full px-3 py-2.5 sm:py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm sm:text-xs focus:outline-none focus:border-brand resize-y"
            />
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-200 transition-colors cursor-pointer text-center"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={progress !== null}
              className="w-full sm:w-auto px-5 py-2.5 sm:py-2 bg-brand text-white font-semibold text-xs rounded-xl hover:bg-ink shadow-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {progress !== null
                  ? uploadedFile
                    ? `Subiendo ${Math.round(progress * 100)} %`
                    : 'Guardando…'
                  : editingDocument
                    ? 'Guardar cambios'
                    : 'Publicar documento'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
