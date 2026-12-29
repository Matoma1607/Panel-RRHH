// Datos de ejemplo en memoria para la vista previa (npm run demo). No se conecta a Firebase.
import { DEFAULT_COMPANY, type AppNotification, type FileParts } from '../types';
import { MONTH_NAMES_ES } from '../utils/celebrationUtils';
import { todayISO } from '../utils/dates';
import { UserError, type Backend, type Collections, type CollectionName, type Session } from './types';

export const DEMO = { code: 'DEMO1234', email: 'rrhh@ejemplo.com', password: 'demo1234' };

const DAY = 86400000;
const ago = (days: number) => Date.now() - days * DAY;
const iso = (days: number) => todayISO(new Date(ago(days)));
const inDays = (days: number) => {
  const d = new Date(Date.now() + days * DAY);
  return `${d.getDate()} de ${MONTH_NAMES_ES[d.getMonth()]}`;
};
const pdf = `data:application/pdf;base64,${btoa(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 5 0 R>>>>/Contents 4 0 R>>endobj\n4 0 obj<</Length 62>>stream\nBT /F1 24 Tf 72 740 Td (Documento de ejemplo - SOLMAR) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'
)}`;

const store: Collections extends infer C ? { [K in keyof C]: C[K][] } : never = {
  announcements: [
    { id: 'a1', createdAt: ago(1), date: iso(1), title: 'Horario especial de fin de año', category: 'Urgente', pinned: true, author: 'Gabinete de RRHH', targetBranch: 'Todas', likes: 14,
      content: 'El jueves 31 de diciembre todas las sucursales atienden de 8:30 a 13:00. El viernes 1 de enero permanecen cerradas.\n\nAntes de cerrar, por favor:\n- Dejen la caja rendida y el resumen enviado.\n- Avisen a los clientes con trabajos pendientes.\n- Apaguen las computadoras y el equipo de aire.\n\nEl sábado 2 de enero se retoma el horario habitual.',
      comments: [
        { id: 'c1', authorName: 'Lucía (Solmar Alem)', text: '¿Los trabajos de taller se entregan igual el 31?', date: `${iso(1)} 10:42` },
        { id: 'c2', authorName: 'RRHH SOLMAR', text: 'Sí, hasta las 12:00.', date: `${iso(1)} 11:05` },
      ] },
    { id: 'a2', createdAt: ago(4), date: iso(4), title: 'Capacitación en lentes progresivos', category: 'Eventos', pinned: false, author: 'Gabinete de RRHH', targetBranch: 'Todas', likes: 9,
      content: 'El martes 12 de enero a las 14:30 hacemos una capacitación sobre toma de medidas y asesoramiento en lentes progresivos. Dura una hora y media y es para el equipo de ventas.\n\nConfirmen asistencia con la persona encargada de su sucursal.', comments: [] },
    { id: 'a3', createdAt: ago(6), date: iso(6), title: 'Cambio de cerradura en el depósito', category: 'General', pinned: false, author: 'Gabinete de RRHH', targetBranch: 'Solmar Alem', likes: 2,
      content: 'Desde el lunes el depósito de la sucursal usa una llave nueva. Está en la caja, a cargo de la persona que abre.', comments: [] },
    { id: 'a4', createdAt: ago(12), date: iso(12), title: 'Cómo pedir vacaciones', category: 'Políticas', pinned: false, author: 'Gabinete de RRHH', targetBranch: 'Todas', likes: 21,
      content: 'Los pedidos de vacaciones se presentan con 30 días de anticipación, con el formulario que está en Documentos. RRHH responde dentro de los 5 días hábiles.', comments: [] },
  ],
  documents: [
    { id: 'd1', createdAt: ago(12), updatedDate: iso(12), title: 'Solicitud de vacaciones.pdf', category: 'Formularios', description: 'Formulario para pedir días de vacaciones. Se entrega firmado en la sucursal.', fileType: 'PDF', fileSize: '184 KB', downloadCount: 32, targetBranch: 'Todas', fileData: pdf },
    { id: 'd2', createdAt: ago(40), updatedDate: iso(40), title: 'Reglamento interno.pdf', category: 'Reglamentos', description: 'Normas de convivencia, horarios, uniforme y uso de equipos.', fileType: 'PDF', fileSize: '1.2 MB', downloadCount: 57, targetBranch: 'Todas', fileData: pdf },
    { id: 'd3', createdAt: ago(20), updatedDate: iso(20), title: 'Guía de atención al cliente.docx', category: 'Guías', description: 'Pasos para recibir, asesorar y hacer el seguimiento de cada cliente.', fileType: 'DOCX', fileSize: '420 KB', downloadCount: 18, targetBranch: 'Todas', fileData: pdf },
    { id: 'd4', createdAt: ago(8), updatedDate: iso(8), title: 'Turnos de enero.xlsx', category: 'General', description: 'Distribución de turnos del equipo para enero.', fileType: 'XLSX', fileSize: '36 KB', downloadCount: 11, targetBranch: 'Solmar Alem', fileData: pdf },
  ],
  celebrations: [
    { id: 'f1', employeeName: 'Carolina Paz', department: 'Ventas', date: inDays(0), type: 'birthday', greetingsCount: 1, greetings: [{ id: 'g1', authorName: 'Diego', branch: 'Solmar Central', message: '¡Feliz cumple, Caro!', date: `${iso(0)} 09:10` }] },
    { id: 'f2', employeeName: 'Martín Ledesma', department: 'Taller', date: inDays(3), type: 'birthday', greetingsCount: 0 },
    { id: 'f3', employeeName: 'Julieta Romano', department: 'Administración', date: inDays(9), type: 'anniversary', yearsAtCompany: 5, greetingsCount: 0 },
    { id: 'f4', employeeName: 'Ezequiel Sosa', department: 'Calibrado', date: inDays(24), type: 'birthday', greetingsCount: 0 },
  ],
  notifications: [
    { id: 'n1', createdAt: ago(1), itemId: 'a1', title: 'Horario especial de fin de año', message: 'El jueves 31 de diciembre todas las sucursales atienden de 8:30 a 13:00.', type: 'announcement', date: '', read: false, linkTab: 'feed', targetBranch: 'Todas' },
    { id: 'n2', createdAt: ago(8), itemId: 'd4', title: 'Nuevo documento: Turnos de enero', message: 'Distribución de turnos del equipo para enero.', type: 'document', date: '', read: false, linkTab: 'documents', targetBranch: 'Solmar Alem' },
  ] as AppNotification[],
};

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((fn) => fn());
const files = new Map<string, Blob>();
const wait = (ms = 350) => new Promise<void>((r) => setTimeout(r, ms));

let session: Session | null = null;
let onSession: (s: Session | null) => void = () => {};
const enter = (next: Session | null) => onSession((session = next));

const patch = <K extends CollectionName>(name: K, id: string, change: (item: Collections[K]) => Partial<Collections[K]>) => {
  const list = store[name] as Collections[K][];
  const i = list.findIndex((x) => x.id === id);
  if (i >= 0) list[i] = { ...list[i], ...change(list[i]) };
  changed();
};

export const backend: Backend = {
  onSession(cb) {
    onSession = cb;
    cb(session);
    return () => {};
  },
  async loginBranch(branch, code) {
    await wait();
    if (code.trim().toUpperCase() !== DEMO.code) throw new UserError('El código no corresponde a esa sucursal.');
    enter({ role: 'branch', branch });
  },
  async loginAdmin(email, password) {
    await wait();
    if (email.trim() !== DEMO.email || password !== DEMO.password) {
      throw new UserError('El correo o la contraseña no son correctos.');
    }
    enter({ role: 'admin', email });
  },
  sendPasswordReset: () => wait(),
  async changePassword(current, next) {
    await wait();
    if (current !== DEMO.password) throw new UserError('La contraseña actual no es correcta.');
    DEMO.password = next;
  },
  async logout() {
    enter(null);
  },
  subscribe(name, who, onData) {
    const push = () =>
      onData(
        (store[name] as Array<{ targetBranch?: string }>).filter(
          (x) => who.role === 'admin' || name === 'celebrations' || ['Todas', who.branch].includes(x.targetBranch ?? 'Todas')
        ) as never
      );
    const timer = setTimeout(push, 500);
    listeners.add(push);
    return () => {
      clearTimeout(timer);
      listeners.delete(push);
    };
  },
  subscribeCompany(onData) {
    onData(DEFAULT_COMPANY);
    return () => {};
  },
  async save(name, item) {
    await wait();
    if (store[name].some((x) => x.id === item.id)) patch(name, item.id, () => item);
    else (store[name] as unknown[]).push(item);
    changed();
  },
  async remove(name, id) {
    const list = store[name] as { id: string }[];
    list.splice(list.findIndex((x) => x.id === id), 1);
    changed();
  },
  saveCompany: () => wait(),
  async like(id, delta) {
    patch('announcements', id, (a) => ({ likes: a.likes + delta }));
  },
  async comment(id, comment) {
    patch('announcements', id, (a) => ({ comments: [...a.comments, comment] }));
  },
  async greet(id, greeting) {
    patch('celebrations', id, (c) => ({
      greetings: [...(c.greetings ?? []), greeting],
      greetingsCount: c.greetingsCount + 1,
    }));
  },
  async countDownload(id) {
    patch('documents', id, (d) => ({ downloadCount: d.downloadCount + 1 }));
  },
  async uploadFile(id, file, onProgress) {
    for (const f of [0.3, 0.7, 1]) {
      await wait(200);
      onProgress(f);
    }
    files.set(id, file);
    return { version: 'demo', count: 1 } satisfies FileParts;
  },
  async removeFile() {},
  async loadFile(doc) {
    await wait();
    return files.get(doc.id) ?? (await (await fetch(doc.fileData!)).blob());
  },
};
