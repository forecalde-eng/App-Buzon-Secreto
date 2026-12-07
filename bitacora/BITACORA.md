# Bitácora Técnica — Proyecto Buzón Secreto

> Registro vivo del desarrollo Spec-Anchored (decisiones, dependencias, pruebas en iPhone, errores/causas y capturas).  
> Este documento sirve como fuente directa para redactar la sección **Desarrollo** del Informe (Formato A) y preparar la sustentación.

---

## 1. Estado general por fases

| Fase | Descripción | Estado | Fecha |
|---|---|---|---|
| **Fase 0A** | Cimientos SDD (`specs/`, `BITACORA.md`, `.gitignore`) | Completada | 2026-12-07 |
| **Fase 0B** | Verificación de entorno y proyecto Expo (`cifrado-app/`) | Completada (verificada en iPhone) | 2026-12-07 |
| **Fase 1** | Motor criptográfico local (`cripto.ts` + tests + medición iPhone) | Completada (verificada en iPhone) | 2026-12-07 |
| **Fase 2** | 3 pantallas y flujo A → B en memoria | Completada (verificada en iPhone) | 2026-12-07 |
| **Fase 3** | Integración con Firebase Firestore | Completada (verificada en iPhone y Console) | 2026-12-07 |
| **Fase 4** | Pulido, auditoría, README y subida a GitHub (`forecalde-eng`) | Completada (pendiente solo ensayo/video Plan B) | 2026-12-07 |
| **Fase 5** | Informe (Formato A) y Presentación (Formato B) | Pendiente | — |

---

## 2. Registro de decisiones (ADR ligero)

| ID | Fecha | Decisión | Motivo | Spec relacionada |
|---|---|---|---|---|
| `DEC-01` | 2026-12-07 | Usar **TypeScript** en `cifrado-app/`. | Coincide con el código de referencia del contexto y da seguridad de tipos en contratos criptográficos y de datos. | `ARQ-01` |
| `DEC-02` | 2026-12-07 | Estructura unificada en raíz (`specs/`, `bitacora/`, `Documentos/`, `cifrado-app/`). | Permite versionar specs, bitácora y código juntos en un solo repositorio de GitHub (`forecalde-eng`). | `ARQ-02` |
| `DEC-03` | 2026-12-07 | Metodología Spec-Anchored liviana y estricta con cronograma tentativo. | Garantiza trazabilidad total sin frenar el ritmo de avance ni agregar burocracia innecesaria. | `SPEC-00` |
| `DEC-04` | 2026-12-07 | Usar interfaz `repositorio.ts` desacoplada (memoria en Fase 2 → Firestore en Fase 3). | Permite probar el flujo completo de UI en el iPhone antes de configurar Firebase y hacer el cambio de backend sin tocar las pantallas. | `ARQ-05`, `UI-06` |
| `DEC-05` | 2026-12-07 | Mantener las rutas de `expo-router` en `cifrado-app/src/app/` (convención nativa de `default@sdk-58`). | Evita modificar la estructura oficial de la plantilla SDK 58 y mantiene el alias `@/* -> ./src/*`. Specs `00` y `02` actualizadas para cero desfase. | `ARQ-02`, `UI-01` |
| `DEC-06` | 2026-12-07 | Mantener `ITERACIONES_PBKDF2 = 10000`. | Medición real en iPhone físico: **788 ms** (cifrado) y **749 ms** (descifrado), por debajo del umbral de ~1 s. Buen balance entre seguridad y fluidez para la demo. | `CRIP-02` |
| `DEC-07` | 2026-12-07 | Agregar prefijo verificable `BUZON1:` dentro del texto cifrado (`Opción A`). | Elimina falsos positivos accidentales por clave incorrecta en `crypto-js` AES-CBC sin cambiar el esquema de Firestore ni agregar dependencias. Se documenta que no sustituye un MAC/AEAD. | `CRIP-05` |

---

## 3. Registro de dependencias aprobadas

| Paquete | Versión | Fase | Propósito | Compatibilidad Expo Go |
|---|---|---|---|---|
| `expo` (plantilla `default@sdk-58`) | `~58.1.1` | 0B | Framework base Expo SDK 58 + `expo-router` `~58.0.34` + TypeScript `~6.0.3` | Compatible con Expo Go `SDK 58.0.0` |
| `expo-crypto` | `~58.0.9` | 1 | Generación criptográficamente segura de `salt` e `iv` (16 bytes) | Instalado vía `npx expo install` (SDK 58) |
| `crypto-js` | `^4.2.0` | 1 | Cifrado simétrico AES-256-CBC (PKCS7) y derivación PBKDF2-HMAC-SHA256 | JS puro, sin módulo nativo |
| `@types/crypto-js` | `^4.2.2` | 1 | Tipos TypeScript (`devDependency`) para `crypto-js` | Solo compilación |
| `expo-clipboard` | `~58.0.4` | 2 | Copiar código corto al portapapeles en pantalla Enviar (`UI-03`) | Instalado vía `npx expo install` (SDK 58) |
| `firebase` | `^13.4.0` | 3 | SDK web modular para Cloud Firestore (`firebase/app`, `firebase/firestore`) | Compatible con Expo Go (long polling auto-detectado) |

---

## 4. Mediciones en dispositivo físico (iPhone + Expo Go)

- **Versión de Expo Go reportada en iPhone:** `SDK 58.0.0` (verificada compatibilidad con `expo@58.1.1`, Node `v26.12.0`, npm `11.20.0`)
- **Tiempo de PBKDF2-HMAC-SHA256 (10 000 iteraciones):** **788 ms** (cifrado) / **749 ms** (descifrado) — bajo el límite de ~1 s, se mantienen las 10 000 iteraciones.

---

## 5. Registro de errores y causa raíz

| # | Fecha | Fase | Error observado | Causa raíz | Solución aplicada |
|---|---|---|---|---|---|
| 1 | 2026-12-07 | 2 (regresión `CRIP-05`) | En `cripto.test.ts` (20 claves incorrectas), 1 intento devolvió `'V'` en lugar de `null`. | En `crypto-js`, AES-CBC no autentica el texto cifrado y `Pkcs7.unpad` no valida que todos los bytes de padding sean iguales ni estén en rango `1..16`; si el último byte aleatorio descifrado coincide con `length - 1` (`0x1F` = 31) y el byte restante es ASCII válido (`0x56` = `'V'`), `toString(Utf8)` no falla. | Aprobada `Opción A` (`DEC-07`): actualizada `SPEC-01` (`CRIP-05`) y agregado prefijo verificable `BUZON1:` en `cripto.ts`. Verificado con 50 claves incorrectas en `cripto.test.ts` (0 falsos positivos). |
| 2 | 2026-12-07 | 3 (prueba inicial Firestore) | Al enviar `FP4YN4` no apareció ningún documento en Firebase Console. | El iPhone seguía ejecutando el bundle en caché de Fase 2 (en memoria), comprobado porque Firestore devolvió `404` y el `ciphertext` tenía 44 chars Base64 (sin `BUZON1:`). | Cerrado Expo Go, reiniciado Metro con `npx expo start -c` y reescaneado QR. Nuevo envío `N4QWBG` guardado en Firestore con `ciphertext` de 64 chars, `iv`, `salt` y `creadoEn`. |

---

## 6. Checklist de capturas para el Informe (Formato A)

- [x] `[CAPTURA: pantalla Enviar con mensaje y clave]` *(captura de `N4QWBG`)*
- [x] `[CAPTURA: código generado y texto cifrado mostrado]` *(captura de `N4QWBG`)*
- [x] `[CAPTURA: documento en Firestore con solo ciphertext/iv/salt]` *(captura de `mensajes/N4QWBG`)*
- [x] `[CAPTURA: pantalla Recibir con mensaje descifrado]` *(captura de `N4QWBG` descifrado)*
- [x] `[CAPTURA: error con clave incorrecta]` *(captura de `N4QWBG` con `fors0409`)*

---

## 7. Diario de sesiones

### 2026-12-07 — Fase 0A: Cimientos SDD
- **Hecho:**
  - Leído el documento base `Documentos/CONTEXTO-Proyecto-Final-Cifrado.md`.
  - Acordadas las decisiones iniciales con el estudiante (`DEC-01` a `DEC-04`).
  - Creadas las 4 especificaciones ancladas en `specs/`: `00-arquitectura-y-reglas.md`, `01-criptografia.md`, `02-ui-y-flujos.md`, `03-firebase-y-datos.md`.
  - Creada la bitácora `bitacora/BITACORA.md` y el archivo `.gitignore` raíz protegiendo `.env`.
- **Siguiente paso:** Tras aprobación de Fase 0A, avanzar a **Fase 0B** para inspeccionar el entorno local (`node`/`npm`) y la compatibilidad exacta con Expo Go `SDK 58.0.0` antes de inicializar `cifrado-app/`.

### 2026-12-07 — Fase 0B: Entorno y proyecto Expo (`cifrado-app/`)
- **Hecho:**
  - Verificadas versiones locales: Node `v26.12.0`, npm `11.20.0`, Git `2.36.1`.
  - Confirmado en npm que `expo@latest` es `58.1.1` (SDK 58), coincidiendo con Expo Go `SDK 58.0.0` en el iPhone.
  - Inicializado Git en la raíz (`main`) para mantener un solo repositorio unificado.
  - Creado `cifrado-app/` con `npx create-expo-app@latest cifrado-app` (plantilla `default@sdk-58`, `expo-router ~58.0.34`, React Native `0.88.1`, TypeScript `~6.0.3`).
  - Detectado que SDK 58 ubica las pantallas en `cifrado-app/src/app/`; actualizadas `specs/00-arquitectura-y-reglas.md` y `specs/02-ui-y-flujos.md` (`DEC-05`).
- **Verificación:** Confirmado con capturas en iPhone físico (Expo Go `SDK 58.0.0`): cargaron las pantallas iniciales de la plantilla (`Home` y `Explore`) sin errores. **Fase 0B cerrada.**

### 2026-12-07 — Fase 1: Motor criptográfico local (`cripto.ts`)
- **Hecho:**
  - Instalados con confirmación: `expo-crypto ~58.0.9`, `crypto-js ^4.2.0` y `@types/crypto-js ^4.2.2`.
  - Limpiado el código de ejemplo de la plantilla starter (`components`, `constants`, `hooks`, `explore.tsx`, `scripts`).
  - Implementado `cifrado-app/src/lib/cripto.ts` según `SPEC-01` (`CRIP-01..05`).
  - Implementado y ejecutado `cifrado-app/src/lib/cripto.test.ts` en Node (`5/5` pruebas en verde, `tsc --noEmit` sin errores).
  - Creada pantalla temporal de verificación en `cifrado-app/src/app/index.tsx` para medir el rendimiento de PBKDF2 en el iPhone.
- **Verificación en iPhone:** 3/3 comprobaciones en verde (`roundtrip`, clave incorrecta → `null`, `salt`/`iv`/`ciphertext` únicos cada vez). Medición real: **788 ms** de cifrado y **749 ms** de descifrado con `10 000` iteraciones (`DEC-06`). **Fase 1 cerrada.**

### 2026-12-07 — Fase 2: Pantallas y flujo A → B en memoria
- **Hecho:**
  - Instalado `expo-clipboard ~58.0.4` con confirmación.
  - Creados `src/lib/codigo.ts` (`UI-07`) y `src/lib/repositorio.ts` (`UI-06`, almacén temporal en memoria).
  - Creadas las 3 pantallas en `src/app/`: `_layout.tsx`, `index.tsx`, `enviar.tsx` y `recibir.tsx`.
  - Verificado `tsc --noEmit` con **0 errores**.
  - Al ejecutar regresión de `cripto.test.ts`, se detectó un falso positivo aislado de AES-CBC sin autenticación (`'V'` con clave incorrecta); registrado en sección 5 para decisión antes de tocar `cripto.ts`.
- **Verificación en iPhone:** Confirmado con capturas el flujo completo: envío con código `CZCN8H`, clave incorrecta (`123456`) → `"Clave incorrecta"`, clave correcta (`1234`) → `"Hola test"`, código inexistente (`ZZZZHAG`) → `"No se encontró ningún mensaje con ese código."`. **Fase 2 cerrada.**

### 2026-12-07 — Fase 3: Integración con Firebase Firestore
- **Hecho:**
  - Creado proyecto dedicado `buzon-secreto-itq` (Plan Spark) en Firebase Console con app Web registrada, Firestore creado y reglas `FB-03` publicadas.
  - Instalado `firebase ^13.4.0` con confirmación.
  - Creados `cifrado-app/.env.example`, `cifrado-app/.env` (verificado con `git check-ignore` que queda excluido de Git) y `cifrado-app/src/lib/firebase.ts`.
  - Actualizado `cifrado-app/src/lib/repositorio.ts` para delegar a Firestore sin modificar las 3 pantallas (`ARQ-05`).
  - Verificados `tsc --noEmit` (0 errores) y `cripto.test.ts` (5/5 ✅).
- **Verificación completa:** Envío `N4QWBG` confirmado en Firestore Console con únicamente `ciphertext`, `iv`, `salt` y `creadoEn`. Recepción remota verificada en iPhone: clave incorrecta (`fors0409`) → `"Clave incorrecta"`; clave correcta → `"Hola profe, esto es un secreto"`. **Fase 3 cerrada.**

### 2026-12-07 — Fase 4 (Paso 1): Auditoría de seguridad y `README.md`
- **Hecho:**
  - Auditoría de código en `cifrado-app/src/`: **0** llamadas a `console.*`, **0** usos de `WordArray.random`, **0** credenciales embebidas (`ARQ-06` completado).
  - Verificado `git status --untracked-files=all`: `cifrado-app/.env` está 100% excluido por `.gitignore`, mientras `cifrado-app/.env.example` sí se versiona.
  - Verificados `tsc --noEmit` (0 errores) y `cripto.test.ts` (5/5 ✅).
  - Creado `README.md` raíz documentando arquitectura, diseño criptográfico, estructura SDD e instrucciones de ejecución.
- **Hecho (continuación Fase 4):**
  - Verificada observación en Modo Avión: los documentos recién leídos (`N4QWBG`) se responden desde la caché en memoria de Firestore y validan la clave localmente; `traducirErrorFirebase` cubre errores de red/permisos en español.
  - Eliminados archivos genéricos sin uso de la plantilla Expo (`cifrado-app/.claude`, `cifrado-app/AGENTS.md`, `cifrado-app/README.md`).
  - Creado repositorio público `https://github.com/forecalde-eng/App-Buzon-Secreto` y realizado commit inicial verificado sin `.env`.
- **Pendiente fuera de código:** Grabar video corto de respaldo (Plan B) y ensayar la demo en vivo (2–3 min) antes de la sustentación.
