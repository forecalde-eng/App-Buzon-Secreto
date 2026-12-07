import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  doc,
  type Firestore,
  getDoc,
  getFirestore,
  initializeFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

import { generarCodigoCorto, normalizarCodigo } from '@/lib/codigo';
import type { Paquete } from '@/lib/cripto';

// [FB-02, FB-03] Constantes alineadas con las reglas de Firestore
const COLECCION_MENSAJES = 'mensajes';
const LIMITE_CIPHERTEXT = 5000;
const MAX_INTENTOS_CODIGO = 5;

let dbCache: Firestore | null = null;

// [FB-01] Lee las credenciales desde .env (EXPO_PUBLIC_*) e inicializa Firestore de forma segura
function obtenerDb(): Firestore {
  if (dbCache) {
    return dbCache;
  }

  const config = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  };

  const faltantes = Object.entries(config)
    .filter(([, valor]) => !valor || !valor.trim())
    .map(([clave]) => clave);

  if (faltantes.length > 0) {
    throw new Error(
      'Falta configurar las credenciales de Firebase en el archivo .env (reinicia Expo con "npx expo start -c" después de editarlo).'
    );
  }

  const yaExistia = getApps().length > 0;
  const app = yaExistia ? getApp() : initializeApp(config);

  // En Expo Go (iOS/Android), auto-detectar long polling evita bloqueos en redes Wi-Fi restrictivas
  dbCache = yaExistia
    ? getFirestore(app)
    : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });

  return dbCache;
}

// [FB-06] Convierte errores técnicos de Firebase en mensajes claros en español
function traducirErrorFirebase(error: unknown): Error {
  if (error instanceof Error) {
    const codigo = (error as { code?: string }).code ?? '';

    if (codigo === 'unavailable' || /network|offline|fetch/i.test(error.message)) {
      return new Error(
        'No hay conexión con el servidor. Verifica tu internet e intenta de nuevo.'
      );
    }

    if (codigo === 'permission-denied') {
      return new Error(
        'Permiso denegado por Firestore. Verifica las reglas de seguridad o el tamaño del mensaje.'
      );
    }

    return error;
  }

  return new Error('Ocurrió un error inesperado al comunicarse con Firebase.');
}

// [FB-02, FB-04] Guarda SOLO ciphertext, iv, salt y creadoEn bajo mensajes/{CODIGO} sin sobrescribir existentes
export async function guardarMensajeFirestore(paquete: Paquete): Promise<string> {
  if (paquete.ciphertext.length >= LIMITE_CIPHERTEXT) {
    throw new Error(
      'El mensaje cifrado supera el límite permitido (5 000 caracteres). Acórtalo e intenta de nuevo.'
    );
  }

  try {
    const db = obtenerDb();

    for (let intento = 0; intento < MAX_INTENTOS_CODIGO; intento += 1) {
      const codigo = generarCodigoCorto();
      const ref = doc(db, COLECCION_MENSAJES, codigo);
      const existente = await getDoc(ref);

      if (!existente.exists()) {
        await setDoc(ref, {
          ciphertext: paquete.ciphertext,
          iv: paquete.iv,
          salt: paquete.salt,
          creadoEn: serverTimestamp(),
        });
        return codigo;
      }
    }

    throw new Error('No se pudo asignar un código disponible. Intenta nuevamente.');
  } catch (error) {
    throw traducirErrorFirebase(error);
  }
}

// [FB-05] Consulta un mensaje cifrado por su código corto; devuelve null si no existe
export async function leerMensajeFirestore(codigoEntrada: string): Promise<Paquete | null> {
  const codigo = normalizarCodigo(codigoEntrada);
  if (!codigo) {
    return null;
  }

  try {
    const db = obtenerDb();
    const ref = doc(db, COLECCION_MENSAJES, codigo);
    const snapshot = await getDoc(ref);

    if (!snapshot.exists()) {
      return null;
    }

    const datos = snapshot.data();
    if (
      typeof datos.ciphertext !== 'string' ||
      typeof datos.iv !== 'string' ||
      typeof datos.salt !== 'string'
    ) {
      return null;
    }

    return {
      ciphertext: datos.ciphertext,
      iv: datos.iv,
      salt: datos.salt,
    };
  } catch (error) {
    throw traducirErrorFirebase(error);
  }
}
