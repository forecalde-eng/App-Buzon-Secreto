import CryptoJS from 'crypto-js';
import * as ExpoCrypto from 'expo-crypto';

// [CRIP-02] Número de iteraciones de PBKDF2-HMAC-SHA256 (ajustable en spec si excede ~1 s en iPhone)
export const ITERACIONES_PBKDF2 = 10000;

// [CRIP-05] Prefijo interno verificable para evitar falsos positivos accidentales con clave incorrecta en AES-CBC
const PREFIJO_VERIFICACION = 'BUZON1:';

// [CRIP-04] Paquete cifrado que viaja y se guarda en Firestore (nunca incluye la clave)
export type Paquete = {
  ciphertext: string;
  iv: string;
  salt: string;
};

// Convierte un arreglo de bytes aleatorios a texto hexadecimal (16 bytes -> 32 caracteres hex)
function aHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// [CRIP-02] Deriva una clave AES de 256 bits a partir de la clave del usuario y el salt aleatorio
function derivarClave(clave: string, saltHex: string) {
  return CryptoJS.PBKDF2(clave, CryptoJS.enc.Hex.parse(saltHex), {
    keySize: 256 / 32,
    iterations: ITERACIONES_PBKDF2,
    hasher: CryptoJS.algo.SHA256,
  });
}

// [CRIP-01, CRIP-03, CRIP-04] Cifra texto plano con AES-256-CBC (PKCS7) usando salt e IV seguros de expo-crypto
export function cifrar(texto: string, clave: string): Paquete {
  const salt = aHex(ExpoCrypto.getRandomBytes(16));
  const iv = aHex(ExpoCrypto.getRandomBytes(16));
  const claveDerivada = derivarClave(clave, salt);

  const cifrado = CryptoJS.AES.encrypt(
    `${PREFIJO_VERIFICACION}${texto}`,
    claveDerivada,
    {
      iv: CryptoJS.enc.Hex.parse(iv),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    }
  );

  return {
    ciphertext: cifrado.toString(),
    iv,
    salt,
  };
}

// [CRIP-01, CRIP-04, CRIP-05] Descifra un paquete; devuelve el texto original o null si la clave es incorrecta o el dato está dañado
export function descifrar(paquete: Paquete, clave: string): string | null {
  try {
    const claveDerivada = derivarClave(clave, paquete.salt);
    const descifrado = CryptoJS.AES.decrypt(paquete.ciphertext, claveDerivada, {
      iv: CryptoJS.enc.Hex.parse(paquete.iv),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });

    const textoPlano = descifrado.toString(CryptoJS.enc.Utf8);
    if (!textoPlano.startsWith(PREFIJO_VERIFICACION)) {
      return null;
    }

    return textoPlano.slice(PREFIJO_VERIFICACION.length);
  } catch {
    return null;
  }
}
