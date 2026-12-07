import * as ExpoCrypto from 'expo-crypto';

// [UI-07] Alfabeto de códigos cortos sin caracteres confusos (excluye 0/O y 1/I/L)
const ALFABETO_CODIGO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LONGITUD_CODIGO = 6;

// [UI-07] Genera un código corto aleatorio de 6 caracteres usando aleatoriedad segura de expo-crypto
export function generarCodigoCorto(): string {
  const bytes = ExpoCrypto.getRandomBytes(LONGITUD_CODIGO);
  let codigo = '';

  for (let i = 0; i < LONGITUD_CODIGO; i += 1) {
    codigo += ALFABETO_CODIGO[bytes[i] % ALFABETO_CODIGO.length];
  }

  return codigo;
}

// [UI-07] Limpia espacios y convierte a mayúsculas el código ingresado por el usuario
export function normalizarCodigo(entrada: string): string {
  return entrada.replace(/\s+/g, '').toUpperCase();
}
