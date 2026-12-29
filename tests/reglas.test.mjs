// Prueba las reglas de Firestore contra el emulador (necesita Java 21 o superior):
//   npx firebase-tools emulators:exec --only firestore "npm run test:reglas"
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, increment, query, setDoc, updateDoc, where } from 'firebase/firestore';

let env, anon, alem, admin;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-solmar',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
  anon = env.authenticatedContext('anonimo').firestore();
  alem = env.authenticatedContext('alem', { role: 'branch', branch: 'Solmar Alem' }).firestore();
  admin = env.authenticatedContext('rrhh', { role: 'admin' }).firestore();
});
after(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const post = { title: 'Hola', likes: 0, comments: [] };
    await setDoc(doc(db, 'announcements/todas'), { ...post, targetBranch: 'Todas' });
    await setDoc(doc(db, 'announcements/central'), { ...post, targetBranch: 'Solmar Central' });
    await setDoc(doc(db, 'documents/central'), { title: 'X', downloadCount: 0, targetBranch: 'Solmar Central' });
    await setDoc(doc(db, 'documents/central/parts/v-0'), { data: 'x' });
    await setDoc(doc(db, 'documents/todas'), { title: 'X', downloadCount: 0, targetBranch: 'Todas' });
    await setDoc(doc(db, 'documents/todas/parts/v-0'), { data: 'x' });
    await setDoc(doc(db, 'celebrations/c'), { employeeName: 'Ana', greetingsCount: 0 });
  });
});

const mine = (name) => query(collection(alem, name), where('targetBranch', 'in', ['Todas', 'Solmar Alem']));
const comment = { id: 'c1', authorName: 'Ana (Solmar Alem)', text: 'Gracias', date: '2026-12-29 10:00' };
const greeting = { id: 'g1', authorName: 'Ana', branch: 'Solmar Alem', message: 'Felicidades', date: '2026-12-29 10:00' };

test('una cuenta sin permiso no lee ni escribe', async () => {
  await assertFails(getDoc(doc(anon, 'announcements/todas')));
  await assertFails(getDocs(collection(anon, 'celebrations')));
  await assertFails(setDoc(doc(anon, 'announcements/x'), { title: 'x' }));
});

test('la sucursal ve lo general y lo suyo, no lo de otra', async () => {
  await assertSucceeds(getDocs(mine('announcements')));
  await assertSucceeds(getDocs(mine('documents')));
  await assertFails(getDocs(collection(alem, 'announcements')));
  await assertFails(getDoc(doc(alem, 'documents/central')));
  await assertFails(getDoc(doc(alem, 'documents/central/parts/v-0')));
  await assertSucceeds(getDoc(doc(alem, 'documents/todas/parts/v-0')));
});

test('la sucursal no publica, edita ni borra', async () => {
  await assertFails(setDoc(doc(alem, 'announcements/x'), { title: 'x', targetBranch: 'Todas' }));
  await assertFails(updateDoc(doc(alem, 'announcements/todas'), { title: 'Otro' }));
  await assertFails(deleteDoc(doc(alem, 'documents/todas')));
  await assertFails(setDoc(doc(alem, 'company/main'), { name: 'x' }));
});

test('me gusta: de a uno', async () => {
  await assertSucceeds(updateDoc(doc(alem, 'announcements/todas'), { likes: increment(1) }));
  await assertFails(updateDoc(doc(alem, 'announcements/todas'), { likes: increment(50) }));
});

test('comentarios: se agregan, no se borran ni se firman como RRHH', async () => {
  const ref = doc(alem, 'announcements/todas');
  await assertSucceeds(updateDoc(ref, { comments: arrayUnion(comment) }));
  await assertFails(updateDoc(ref, { comments: [] }));
  await assertFails(updateDoc(ref, { comments: arrayUnion({ ...comment, id: 'c2', authorName: 'RRHH SOLMAR' }) }));
  await assertFails(updateDoc(doc(alem, 'announcements/central'), { comments: arrayUnion(comment) }));
});

test('saludos: solo a nombre de la propia sucursal', async () => {
  const ref = doc(alem, 'celebrations/c');
  await assertSucceeds(updateDoc(ref, { greetings: arrayUnion(greeting), greetingsCount: increment(1) }));
  await assertFails(updateDoc(ref, { greetings: arrayUnion({ ...greeting, id: 'g2', branch: 'Solmar Central' }), greetingsCount: increment(1) }));
});

test('descargas: suma de a una', async () => {
  await assertSucceeds(updateDoc(doc(alem, 'documents/todas'), { downloadCount: increment(1) }));
  await assertFails(updateDoc(doc(alem, 'documents/todas'), { downloadCount: 999 }));
});

test('RRHH administra todo', async () => {
  await assertSucceeds(getDocs(collection(admin, 'announcements')));
  await assertSucceeds(setDoc(doc(admin, 'announcements/x'), { title: 'x', targetBranch: 'Todas' }));
  await assertSucceeds(setDoc(doc(admin, 'documents/x/parts/v-0'), { data: 'x' }));
  await assertSucceeds(deleteDoc(doc(admin, 'documents/central')));
});
