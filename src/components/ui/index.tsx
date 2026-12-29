import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ');

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-ink',
  secondary: 'bg-white text-ink border border-line hover:bg-canvas',
  quiet: 'text-brand hover:bg-canvas',
  danger: 'bg-red-700 text-white hover:bg-red-800',
};

export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:opacity-55',
        VARIANTS[variant],
        className
      )}
      {...props}
    />
  );
}

export function IconButton({ label, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-canvas hover:text-ink',
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-xl border border-line bg-white', className)}>{children}</div>;
}

export function Skeleton({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div className="space-y-4" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <Card key={i} className="animate-pulse space-y-3 p-5">
          <div className="h-3 w-24 rounded bg-line" />
          <div className="h-5 w-2/3 rounded bg-line" />
          <div className="h-3 w-full rounded bg-canvas" />
          <div className="h-3 w-5/6 rounded bg-canvas" />
        </Card>
      ))}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <Card className="px-6 py-12 text-center">
      <p className="font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{text}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </Card>
  );
}

export const LoadError = () => (
  <EmptyState
    title="No pudimos cargar esta sección"
    text="Revisá la conexión y recargá la página. Si sigue igual, avisale a RRHH."
    action={<Button onClick={() => location.reload()}>Recargar</Button>}
  />
);

export function Dialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className={cx(
        'm-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-xl bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/50',
        wide ? 'max-w-3xl' : 'max-w-md'
      )}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-balance">{title}</h2>
          <IconButton label="Cerrar" onClick={onClose} className="-mt-1.5 -mr-2">
            <X className="size-5" />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export interface ToastData {
  id: number;
  text: string;
  kind: 'ok' | 'error';
}

export function Toast({ toast, onClose }: { toast: ToastData | null; onClose: () => void }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-24 z-[60] flex justify-center md:bottom-6">
      {toast && (
        <div
          key={toast.id}
          className={cx(
            'pointer-events-auto flex max-w-md animate-in items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg fade-in slide-in-from-bottom-2',
            toast.kind === 'ok' ? 'bg-ink' : 'bg-red-800'
          )}
        >
          {toast.kind === 'ok' ? <CheckCircle2 className="size-5 shrink-0" /> : <AlertCircle className="size-5 shrink-0" />}
          <span>{toast.text}</span>
          <button type="button" aria-label="Cerrar aviso" onClick={onClose} className="-mr-1 p-1 opacity-80 hover:opacity-100">
            <X className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export { cx };
