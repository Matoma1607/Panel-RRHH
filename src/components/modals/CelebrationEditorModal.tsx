import { useState, type FormEvent } from 'react';
import type { CelebrationItem } from '../../types';
import { MONTH_NAMES_ES, parseCelebrationDate } from '../../utils/celebrationUtils';
import { Button, cx, Dialog } from '../ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<CelebrationItem> & { id?: string }) => Promise<boolean>;
  editingCelebration: CelebrationItem | null;
}

const input = 'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:outline-2 focus:outline-teal-600';
const label = 'mb-1 block text-sm font-semibold';
const daysIn = (month: number) => new Date(2024, month, 0).getDate(); // 2024 es bisiesto: admite el 29 de febrero

function Editor({ onClose, onSave, editingCelebration: current }: Props) {
  const start = parseCelebrationDate(current?.date ?? '') ?? { day: new Date().getDate(), month: new Date().getMonth() + 1 };
  const [type, setType] = useState<CelebrationItem['type']>(current?.type ?? 'birthday');
  const [name, setName] = useState(current?.employeeName ?? '');
  const [department, setDepartment] = useState(current?.department ?? '');
  const [day, setDay] = useState(start.day);
  const [month, setMonth] = useState(start.month);
  const [years, setYears] = useState(current?.yearsAtCompany ?? 1);
  const [photo, setPhoto] = useState(current?.avatar?.startsWith('http') ? current.avatar : '');
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const saved = await onSave({
      id: current?.id,
      type,
      employeeName: name.trim(),
      department: department.trim(),
      date: `${day} de ${MONTH_NAMES_ES[month - 1]}`,
      yearsAtCompany: type === 'anniversary' ? years : undefined,
      avatar: photo.trim() || undefined,
    });
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <Dialog title={current ? 'Editar festejo' : 'Agregar festejo'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(['birthday', 'anniversary'] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}
              className={cx('h-11 rounded-lg border text-sm font-semibold', type === t ? 'border-brand bg-brand text-white' : 'border-line hover:bg-canvas')}
            >
              {t === 'birthday' ? 'Cumpleaños' : 'Aniversario'}
            </button>
          ))}
        </div>
        <div>
          <label htmlFor="cel-name" className={label}>Nombre y apellido</label>
          <input id="cel-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="cel-area" className={label}>Área</label>
          <input id="cel-area" required maxLength={60} value={department} onChange={(e) => setDepartment(e.target.value)} className={input} />
        </div>
        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <div>
            <label htmlFor="cel-day" className={label}>Día</label>
            <select id="cel-day" value={day} onChange={(e) => setDay(Number(e.target.value))} className={input}>
              {Array.from({ length: daysIn(month) }, (_, i) => (
                <option key={i} value={i + 1}>{i + 1}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cel-month" className={label}>Mes</label>
            <select
              id="cel-month"
              value={month}
              onChange={(e) => {
                const next = Number(e.target.value);
                setMonth(next);
                setDay((d) => Math.min(d, daysIn(next)));
              }}
              className={cx(input, 'capitalize')}
            >
              {MONTH_NAMES_ES.map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>
        </div>
        {type === 'anniversary' && (
          <div>
            <label htmlFor="cel-years" className={label}>Años en la empresa</label>
            <input id="cel-years" type="number" min={1} max={60} required value={years} onChange={(e) => setYears(Number(e.target.value))} className={input} />
          </div>
        )}
        <div>
          <label htmlFor="cel-photo" className={label}>
            Enlace a una foto <span className="font-normal text-slate-600">(opcional)</span>
          </label>
          <input id="cel-photo" type="url" value={photo} onChange={(e) => setPhoto(e.target.value)} className={input} />
          <p className="mt-1 text-xs text-slate-600">Si no cargás una, se muestran las iniciales.</p>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Guardando…' : current ? 'Guardar cambios' : 'Agregar'}</Button>
        </div>
      </form>
    </Dialog>
  );
}

export function CelebrationEditorModal(props: Props) {
  return props.isOpen ? <Editor key={props.editingCelebration?.id ?? 'nuevo'} {...props} /> : null;
}
