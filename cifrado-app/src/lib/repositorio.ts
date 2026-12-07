import type { Paquete } from '@/lib/cripto';
import { guardarMensajeFirestore, leerMensajeFirestore } from '@/lib/firebase';

// [ARQ-05, UI-06] Repositorio de mensajes conectado a Firebase Firestore (Fase 3).
// Las pantallas consumen esta interfaz sin depender directamente de Firebase.
export function guardarMensaje(paquete: Paquete): Promise<string> {
  return guardarMensajeFirestore(paquete);
}

export function leerMensaje(codigoEntrada: string): Promise<Paquete | null> {
  return leerMensajeFirestore(codigoEntrada);
}
