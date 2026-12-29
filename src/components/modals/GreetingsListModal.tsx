import type { CelebrationItem } from '../../types';
import { formatDate } from '../../utils/dates';
import { Button, Dialog } from '../ui';

interface Props {
  celebration: CelebrationItem;
  onClose: () => void;
  onGreet: () => void;
}

export function GreetingsListModal({ celebration, onClose, onGreet }: Props) {
  return (
    <Dialog title={`Saludos para ${celebration.employeeName}`} onClose={onClose}>
      <ul className="max-h-[50dvh] divide-y divide-line overflow-y-auto">
        {(celebration.greetings ?? []).map((g) => (
          <li key={g.id} className="py-3 first:pt-0">
            <p className="text-sm break-words">{g.message}</p>
            <p className="mt-1 text-xs text-slate-600">
              <strong className="font-semibold text-ink">{g.authorName}</strong>
              {g.branch && `, ${g.branch}`} · {formatDate(g.date)}
            </p>
          </li>
        ))}
      </ul>
      <Button className="mt-4 w-full" onClick={onGreet}>Sumar mi saludo</Button>
    </Dialog>
  );
}
