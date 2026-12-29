// Crea o actualiza las cuentas del portal y prepara los datos para las reglas nuevas.
//
//   node scripts/configurar-accesos.mjs --clave ruta/a/clave.json --admin correo@dominio.com
//   node scripts/configurar-accesos.mjs --clave ruta/a/clave.json --rotar solmar-alem
//
// La clave se baja de Firebase: Configuración del proyecto > Cuentas de servicio.
// Da control total sobre el proyecto: guardala fuera de esta carpeta y borrala al terminar.
import { randomInt } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const { values } = parseArgs({
  options: { clave: { type: 'string' }, admin: { type: 'string', multiple: true }, rotar: { type: 'string' } },
});
if (!values.clave || (!values.admin && !values.rotar)) {
  console.error('Uso: node scripts/configurar-accesos.mjs --clave clave.json --admin correo@dominio.com');
  process.exit(1);
}

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const config = JSON.parse(read('../firebase-applet-config.json'));
const key = JSON.parse(readFileSync(values.clave, 'utf8'));
if (key.project_id !== config.projectId) {
  console.error(`La clave es del proyecto ${key.project_id}, pero el portal usa ${config.projectId}.`);
  process.exit(1);
}

// La lista de sucursales sale de src/types.ts, para no repetirla.
const BRANCHES = [...read('../src/types.ts').match(/ALL_BRANCHES[^[]*\[\] = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
const slug = (b) =>
  b.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const emailOf = (b) => `sucursal-${slug(b)}@panelrrhh.netlify.app`;

// Sin 0/O, 1/I/L, para que se pueda dictar sin errores.
const random = (length) =>
  Array.from({ length }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join('');

const app = initializeApp({ credential: cert(key) });
const auth = getAuth(app);
const db = getFirestore(app, config.firestoreDatabaseId);

/** Devuelve la contraseña si la creó o la cambió; null si la cuenta ya existía. */
async function account(email, claims, length, rotate = false) {
  let user = await auth.getUserByEmail(email).catch((e) => {
    if (e.code === 'auth/user-not-found') return null;
    throw e;
  });
  let password = null;
  if (!user) {
    password = random(length);
    user = await auth.createUser({ email, password, emailVerified: true });
  } else if (rotate) {
    password = random(length);
    await auth.updateUser(user.uid, { password });
    await auth.revokeRefreshTokens(user.uid);
  }
  await auth.setCustomUserClaims(user.uid, claims);
  return password;
}

const file = 'codigos-sucursales.txt';
const lines = [];
const saveCodes = () => writeFileSync(file, `${lines.join('\n')}\n`, { mode: 0o600 });

if (values.rotar) {
  const branch = BRANCHES.find((b) => slug(b) === values.rotar);
  if (!branch) {
    console.error(`No existe esa sucursal. Opciones: ${BRANCHES.map(slug).join(', ')}`);
    process.exit(1);
  }
  lines.push(`${branch}: ${await account(emailOf(branch), { role: 'branch', branch }, 8, true)}`);
} else {
  for (const email of values.admin) {
    const password = await account(email, { role: 'admin' }, 14);
    lines.push(`RRHH ${email}: ${password ?? '(ya existía, conserva su contraseña)'}`);
  }
  for (const branch of BRANCHES) {
    const code = await account(emailOf(branch), { role: 'branch', branch }, 8);
    lines.push(`${branch}: ${code ?? '(ya existía, conserva su código)'}`);
  }

  // Se guardan antes de tocar los datos, para no perderlos si algo falla después.
  saveCodes();

  // Las reglas nuevas exigen saber a qué sucursal apunta cada elemento. Solo completa lo que falta.
  for (const name of ['announcements', 'documents', 'notifications']) {
    const snap = await db.collection(name).get();
    const missing = snap.docs.filter((d) => !d.get('targetBranch'));
    for (const d of missing) await d.ref.update({ targetBranch: 'Todas' });
    console.log(`${name}: ${snap.size} en total, ${missing.length} completados con "Todas"`);
  }

  const receipts = await db.collection('documents').where('category', '==', 'Recibos').get();
  if (receipts.size) {
    console.log(`\nATENCIÓN: hay ${receipts.size} documentos en "Recibos". Revisalos y borralos si tienen datos personales.`);
  }
}

saveCodes();
console.log(`\nListo. Los accesos quedaron en ${file}. Guardalos en un lugar seguro y borrá ese archivo.`);
