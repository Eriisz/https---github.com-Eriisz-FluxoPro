/**
 * Acesso servidor-a-servidor do Muse ao Firestore do FluxoPro.
 *
 * Usado apenas pela rota /api/muse. A autenticação é feita com a conta de
 * serviço do Firebase (Admin SDK), que ignora as firestore.rules — por isso
 * a rota restringe tudo a um único usuário (MUSE_USER_ID) e exige a chave
 * secreta MUSE_API_KEY no header `x-muse-api-key`.
 *
 * Nenhuma credencial é commitada: tudo vem de variáveis de ambiente
 * (Vercel > Settings > Environment Variables). A chave privada chega com
 * `\n` literais no Vercel, por isso o replace abaixo.
 */
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

let cachedApp: App | null = null;

export function getMuseConfig() {
  return {
    apiKey: process.env.MUSE_API_KEY || '',
    userId: process.env.MUSE_USER_ID || '',
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  };
}

export function getAdminApp(): App {
  if (cachedApp) return cachedApp;
  const config = getMuseConfig();
  if (!config.projectId || !config.clientEmail || !config.privateKey) {
    throw new Error(
      'Integração Muse não configurada: faltam FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL ou FIREBASE_PRIVATE_KEY.',
    );
  }
  const existing = getApps()[0];
  cachedApp =
    existing ??
    initializeApp({
      credential: cert({
        projectId: config.projectId,
        clientEmail: config.clientEmail,
        privateKey: config.privateKey,
      }),
    });
  return cachedApp;
}

export function getAdminDb(): Firestore {
  return getFirestore(getAdminApp());
}

/** O único UID autorizado a ser lido/escrito por esta rota. */
export function getMuseUserId(): string {
  const userId = getMuseConfig().userId;
  if (!userId) {
    throw new Error('Integração Muse não configurada: falta MUSE_USER_ID.');
  }
  return userId;
}

/** Compara a chave enviada com a configurada, em tempo constante. */
export function isValidMuseApiKey(provided: string | null): boolean {
  const expected = getMuseConfig().apiKey;
  if (!provided || !expected) return false;
  if (provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}
