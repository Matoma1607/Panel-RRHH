import { useEffect, useState } from 'react';
import { backend } from '#backend';
import type { Session } from '../backend/types';

/** undefined = todavía no se sabe; null = nadie ingresó. */
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(
    () =>
      backend.onSession((next) =>
        // Firebase renueva el token cada hora: si nada cambió, se conserva el mismo objeto.
        setSession((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
      ),
    []
  );
  return session;
}
