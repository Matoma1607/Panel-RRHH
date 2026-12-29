import {
  EmailAuthProvider,
  onIdTokenChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import {
  arrayUnion,
  Bytes,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { ALL_BRANCHES, getBranchSlug, type BranchName, type CompanyInfo, type FileParts } from '../types';
import { UserError, type Backend, type Session } from './types';

// Cada sucursal es una cuenta de Firebase; el código es su contraseña.
// Tiene que coincidir con scripts/configurar-accesos.mjs.
const branchEmail = (branch: BranchName) => `sucursal-${getBranchSlug(branch)}@panelrrhh.netlify.app`;

// Un documento de Firestore admite hasta 1 MiB, así que los archivos van en partes.
const PART_SIZE = 900 * 1024;

const loginError = (error: unknown, wrong: string) => {
  const code = (error as { code?: string })?.code ?? '';
  if (code === 'auth/too-many-requests') {
    return new UserError('Hubo demasiados intentos. Esperá unos minutos y probá de nuevo.');
  }
  if (code === 'auth/network-request-failed') {
    return new UserError('No hay conexión. Revisá internet y probá de nuevo.');
  }
  if (code === 'auth/operation-not-allowed') {
    return new UserError('El ingreso todavía no está habilitado en Firebase.');
  }
  return new UserError(wrong);
};

const requireOnline = () => {
  if (!navigator.onLine) {
    throw new UserError('No hay conexión. El cambio no se guardó.');
  }
};

/** Los campos en undefined se borran, para poder quitar una imagen al editar. */
const forFirestore = (data: object) =>
  Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v === undefined ? deleteField() : v]));

export const backend: Backend = {
  onSession(cb) {
    return onIdTokenChanged(auth, async (user) => {
      if (!user) return cb(null);
      try {
        const { claims } = await user.getIdTokenResult();
        if (claims.role === 'admin') {
          return cb({ role: 'admin', email: user.email ?? '' });
        }
        if (claims.role === 'branch' && ALL_BRANCHES.includes(claims.branch as BranchName)) {
          return cb({ role: 'branch', branch: claims.branch as BranchName });
        }
        // Sesiones viejas (anónimas) o cuentas sin permiso.
        await signOut(auth);
      } catch {
        cb(null);
      }
    });
  },

  async loginBranch(branch, code) {
    try {
      await signInWithEmailAndPassword(auth, branchEmail(branch), code.trim().toUpperCase());
    } catch (error) {
      throw loginError(error, 'El código no corresponde a esa sucursal.');
    }
  },

  async loginAdmin(email, password) {
    try {
      const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
      const { claims } = await user.getIdTokenResult();
      if (claims.role !== 'admin') {
        throw new UserError('Esa cuenta no tiene permiso de administración.');
      }
    } catch (error) {
      if (error instanceof UserError) throw error;
      throw loginError(error, 'El correo o la contraseña no son correctos.');
    }
  },

  async sendPasswordReset(email) {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      if ((error as { code?: string })?.code === 'auth/user-not-found') return;
      throw loginError(error, 'No se pudo enviar el correo. Revisá la dirección.');
    }
  },

  async changePassword(current, next) {
    const user = auth.currentUser;
    if (!user?.email) throw new UserError('Volvé a ingresar y probá de nuevo.');
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
    } catch (error) {
      throw loginError(error, 'La contraseña actual no es correcta.');
    }
    await updatePassword(user, next);
  },

  logout: () => signOut(auth),

  subscribe(name, session: Session, onData, onError) {
    const ref = collection(db, name);
    const source =
      session.role === 'admin' || name === 'celebrations'
        ? ref
        : query(ref, where('targetBranch', 'in', ['Todas', session.branch]));
    return onSnapshot(
      source,
      (snap) => {
        // Sin conexión y sin copia local, un resultado vacío no significa "no hay nada".
        if (snap.empty && snap.metadata.fromCache) return;
        onData(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as never));
      },
      (error) => {
        console.warn(`No se pudo leer ${name}:`, error.code);
        onError();
      }
    );
  },

  subscribeCompany(onData) {
    return onSnapshot(
      doc(db, 'company', 'main'),
      (snap) => snap.exists() && onData(snap.data() as CompanyInfo),
      () => {}
    );
  },

  async save(name, item) {
    requireOnline();
    await setDoc(doc(db, name, item.id), forFirestore(item), { merge: true });
  },

  async remove(name, id) {
    requireOnline();
    if (name === 'documents') {
      const parts = await getDocs(collection(db, 'documents', id, 'parts'));
      await Promise.all(parts.docs.map((p) => deleteDoc(p.ref)));
    }
    await deleteDoc(doc(db, name, id));
  },

  async saveCompany(info) {
    requireOnline();
    await setDoc(doc(db, 'company', 'main'), info, { merge: true });
  },

  like: (id, delta) => updateDoc(doc(db, 'announcements', id), { likes: increment(delta) }),
  comment: (id, comment) => updateDoc(doc(db, 'announcements', id), { comments: arrayUnion(comment) }),
  greet: (id, greeting) =>
    updateDoc(doc(db, 'celebrations', id), {
      greetings: arrayUnion(greeting),
      greetingsCount: increment(1),
    }),
  countDownload: (id) => updateDoc(doc(db, 'documents', id), { downloadCount: increment(1) }),

  async uploadFile(documentId, file, onProgress) {
    requireOnline();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const parts: FileParts = {
      version: Date.now().toString(36),
      count: Math.max(1, Math.ceil(bytes.length / PART_SIZE)),
    };
    try {
      for (let i = 0; i < parts.count; i++) {
        await setDoc(doc(db, 'documents', documentId, 'parts', `${parts.version}-${i}`), {
          data: Bytes.fromUint8Array(bytes.slice(i * PART_SIZE, (i + 1) * PART_SIZE)),
        });
        onProgress((i + 1) / parts.count);
      }
    } catch (error) {
      await this.removeFile(documentId, parts).catch(() => {});
      throw error;
    }
    return parts;
  },

  async removeFile(documentId, parts) {
    await Promise.all(
      Array.from({ length: parts.count }, (_, i) =>
        deleteDoc(doc(db, 'documents', documentId, 'parts', `${parts.version}-${i}`))
      )
    );
  },

  async loadFile(item) {
    if (item.fileParts) {
      const { version, count } = item.fileParts;
      const snaps = await Promise.all(
        Array.from({ length: count }, (_, i) =>
          getDoc(doc(db, 'documents', item.id, 'parts', `${version}-${i}`))
        )
      );
      if (snaps.some((s) => !s.exists())) {
        throw new UserError('El archivo está incompleto. Pedile a RRHH que lo suba de nuevo.');
      }
      return new Blob(snaps.map((s) => (s.data()!.data as Bytes).toUint8Array() as BlobPart));
    }
    // Documentos subidos con la versión anterior.
    const legacy = item.fileData || item.fileUrl;
    if (legacy?.startsWith('data:')) return (await fetch(legacy)).blob();
    throw new UserError('Este documento no tiene un archivo adjunto.');
  },
};
