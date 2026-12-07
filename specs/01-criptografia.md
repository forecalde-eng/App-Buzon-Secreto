# SPEC-01 — Motor Criptográfico Local (`src/lib/cripto.ts`)

- **Archivo objetivo:** `cifrado-app/src/lib/cripto.ts`
- **Archivo de pruebas:** `cifrado-app/src/lib/cripto.test.ts`
- **Estado:** Completada y verificada en Node e iPhone físico (2026-12-07)
- **Última actualización:** 2026-12-07

---

## 1. Requisitos funcionales y de seguridad (`CRIP`)

| ID | Requisito | Especificación exacta | Estado |
|---|---|---|---|
| `CRIP-01` | Cifrado simétrico | **AES-256** en modo **CBC** con relleno **PKCS7** (usando `crypto-js`). | Completado ✅ |
| `CRIP-02` | Derivación de clave | **PBKDF2-HMAC-SHA256** a partir de la clave del usuario y `salt` de 16 bytes; salida de 256 bits (`keySize: 256 / 32`). Valor confirmado: **`10000` iteraciones** (verificado en iPhone: 788 ms cifrado / 749 ms descifrado). | Completado ✅ |
| `CRIP-03` | Aleatoriedad segura | `salt` (16 bytes) e `iv` (16 bytes) se generan en **cada cifrado** exclusivamente con `expo-crypto` (`getRandomBytes(16)`) y se codifican en hexadecimal (32 caracteres cada uno). **Prohibido** usar `CryptoJS.lib.WordArray.random` o `CryptoJS.AES.encrypt(texto, passphrase)`. | Completado ✅ |
| `CRIP-04` | Contrato de API | Exportar el tipo `Paquete` (`{ ciphertext: string; iv: string; salt: string }`), `cifrar(texto: string, clave: string): Paquete` y `descifrar(paquete: Paquete, clave: string): string \| null`. | Completado ✅ |
| `CRIP-05` | Detección de error segura | Antes de cifrar se antepone el prefijo interno verificable `BUZON1:` (`BUZON1:${texto}`). Al descifrar, `descifrar()` captura excepciones, valida UTF-8 y exige que el resultado empiece exactamente por `BUZON1:` (devolviendo el texto sin prefijo); si falla, devuelve `null`. Elimina falsos positivos accidentales por clave incorrecta ($< 2^{-56}$). | Completado ✅ |
| `CRIP-06` | Validación automatizada y en dispositivo | `cripto.test.ts` debe probar: (1) cifrar y descifrar con clave correcta recupera texto original; (2) clave incorrecta devuelve `null`; (3) dos cifrados del mismo texto y misma clave producen `ciphertext`, `iv` y `salt` distintos; (4) soporte de caracteres UTF-8 (tildes, `ñ`, emojis). En iPhone se mide el tiempo real de PBKDF2. | Completado ✅ |

---

## 2. Contrato de datos (`Paquete`)

```ts
export type Paquete = {
  ciphertext: string; // Base64 producido por CryptoJS.AES.encrypt(...).toString()
  iv: string;         // 32 caracteres hexadecimales (16 bytes aleatorios)
  salt: string;       // 32 caracteres hexadecimales (16 bytes aleatorios)
};
```

### Flujo de cifrado (`cifrar`)
1. Generar 16 bytes aleatorios con `ExpoCrypto.getRandomBytes(16)` → convertir a hex → `salt`.
2. Generar 16 bytes aleatorios con `ExpoCrypto.getRandomBytes(16)` → convertir a hex → `iv`.
3. Derivar clave de 256 bits: `PBKDF2(clave, Hex.parse(salt), { keySize: 8, iterations: ITERACIONES, hasher: SHA256 })`.
4. Antepone el prefijo interno `BUZON1:` al texto plano (`BUZON1:${texto}`).
5. Cifrar el contenido con `AES.encrypt(contenido, claveDerivada, { iv: Hex.parse(iv), mode: CBC, padding: Pkcs7 })`.
6. Retornar `{ ciphertext: enc.toString(), iv, salt }`.

### Flujo de descifrado (`descifrar`)
1. Dentro de `try/catch`: derivar la misma clave usando `clave` y `paquete.salt`.
2. Ejecutar `AES.decrypt(paquete.ciphertext, claveDerivada, { iv: Hex.parse(paquete.iv), mode: CBC, padding: Pkcs7 })`.
3. Convertir a `CryptoJS.enc.Utf8`.
4. Verificar que el texto decodificado comience exactamente con `BUZON1:`. Si no coincide o ocurre excepción, retornar `null`; en caso contrario retornar el texto sin el prefijo (`slice('BUZON1:'.length)`).

---

## 3. Dependencias requeridas (a confirmar antes de instalar)

- `crypto-js`: implementación de AES-256-CBC y PBKDF2-HMAC-SHA256.
- `@types/crypto-js`: definiciones de tipos para TypeScript.
- `expo-crypto`: proveedor nativo de bytes aleatorios seguros en iOS/Expo Go.

---

## 4. Limitaciones conocidas (insumo para Informe y Sustentación)

1. **Sin autenticación de integridad (AEAD/MAC):** AES-CBC garantiza confidencialidad, pero no integridad ni autenticidad contra manipulación deliberada del `ciphertext`. El prefijo `BUZON1:` evita falsos positivos accidentales por clave errónea, pero no reemplaza **AES-GCM** ni **Encrypt-then-MAC (HMAC-SHA256)**.
2. **Dependencia de la entropía de la clave:** Una clave débil sigue siendo vulnerable a ataques de diccionario/fuerza bruta fuera de línea si un atacante obtiene el paquete (PBKDF2 encarece el ataque, pero no reemplaza una clave fuerte).
3. **Distribución de claves por canal externo:** Propio del cifrado simétrico; en sistemas de producción se resuelve mediante criptografía asimétrica / intercambio de claves / PKI.

---

## 5. Trazabilidad y verificación

| ID | Implementación | Prueba / Evidencia | Estado |
|---|---|---|---|
| `CRIP-01` | `cifrado-app/src/lib/cripto.ts` | `cripto.test.ts` + iPhone físico | Completado ✅ |
| `CRIP-02` | `cifrado-app/src/lib/cripto.ts` (`derivarClave`) | Medición real en iPhone: 788 ms / 749 ms (`BITACORA.md`) | Completado ✅ |
| `CRIP-03` | `cifrado-app/src/lib/cripto.ts` (`ExpoCrypto.getRandomBytes`) | `cripto.test.ts` + iPhone físico | Completado ✅ |
| `CRIP-04` | `cifrado-app/src/lib/cripto.ts` | Compilación TypeScript sin errores (`tsc --noEmit`) | Completado ✅ |
| `CRIP-05` | `cifrado-app/src/lib/cripto.ts` (`descifrar`) | `cripto.test.ts` (20 claves erróneas + dato dañado) + iPhone | Completado ✅ |
| `CRIP-06` | `cifrado-app/src/lib/cripto.test.ts` | Ejecución en Node (5/5 ✅) + iPhone físico (3/3 ✅) | Completado ✅ |
