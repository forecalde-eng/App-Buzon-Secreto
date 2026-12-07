# CONTEXTO — Proyecto Final: App móvil de cifrado y descifrado de mensajes

> Archivo de contexto para el agente de Antigravity. Léelo completo antes de escribir código.
> Trabajamos **por fases y con confirmación**: al terminar cada fase, detente, resume qué hiciste, cómo verificarlo, y espera mi "ok" antes de seguir.

---

## 1. Datos académicos (usar en informe y presentación)

| Campo | Valor |
|---|---|
| Estudiante | Fausto Omar Recalde |
| Docente | M.Sc. Diego Ortega Garcés (Docente Especialista) |
| Asignatura | Seguridad Informática |
| Carrera | Desarrollo de Software |
| Nivel | Quinto nivel |
| Institución | ITQ — Instituto Superior Tecnológico Quito |
| GitHub institucional | forecalde-eng |
| Fecha de entrega | **15 de diciembre de 2026** (confirmar con el docente) |

## 2. Qué pide el docente (todo lo que se sabe)

- Una **aplicación móvil sencilla** que **cifre y descifre un mensaje**.
- Dinámica: el **lado A cifra y envía**; el **lado B descifra con la clave** y recibe el mensaje.
- Solo se exige que **compile y funcione**. No pidió algoritmo específico, ni APK, ni nada sofisticado.
- **Demostración en vivo** (en clase).
- Entregables: **Informe** y **Presentación**.

> Prioridad absoluta: simple, estable, demostrable en 2 minutos. Nada de funciones extra que arriesguen la demo.

## 3. Idea elegida: "Buzón secreto"

Flujo (clave simétrica, la escribe el usuario):

```
LADO A (emisor)                         FIRESTORE                    LADO B (receptor)
────────────────                        ─────────                    ─────────────────
1. Escribe mensaje + clave
2. App cifra con AES-256
3. Sube SOLO texto cifrado  ─────────►  mensajes/{CÓDIGO}
4. App muestra CÓDIGO (ej. K7P2QX)
5. A le pasa CÓDIGO y CLAVE a B
   por otro medio (voz, WhatsApp)
                                                                     6. Ingresa CÓDIGO + clave
                                        ◄─────────────────────────   7. App descarga texto cifrado
                                                                     8. App descifra localmente
                                                                     9. Muestra el mensaje
```

Puntos clave que demuestran seguridad:
- **La clave nunca se sube a Firebase ni se guarda.** Solo viaja por fuera de la app.
- Firestore solo contiene texto cifrado (si alguien lee la base, no entiende nada).
- Con clave incorrecta, la app muestra "Clave incorrecta" y no revela nada.

## 4. Stack

| Capa | Tecnología |
|---|---|
| App | React Native con **Expo** (Expo Go en iPhone) |
| Lenguaje | TypeScript (si prefiero JS, se acepta JS; confirmar en Fase 0) |
| Navegación | `expo-router` o React Navigation (lo que traiga la plantilla; no agregar más) |
| Cifrado | `crypto-js` (AES-256-CBC + PBKDF2-SHA256) |
| Aleatoriedad | `expo-crypto` (`getRandomBytes`) para salt e IV |
| Backend | Firebase **Firestore** (SDK web modular `firebase`). Sin Auth. |
| IDE | Antigravity |
| Prueba | iPhone físico con Expo Go |

### Decisión de diseño importante (no cambiar sin avisarme)
`crypto-js` **no puede generar números aleatorios seguros dentro de React Native** por sí solo (su generador falla o es débil sin un módulo nativo). Por eso **salt e IV se generan con `expo-crypto`** y se pasan a `crypto-js` en hexadecimal. No usar `CryptoJS.lib.WordArray.random` ni `CryptoJS.AES.encrypt(texto, "passphrase")` directo.

## 5. Diseño criptográfico

- **Algoritmo:** AES-256 en modo CBC con padding PKCS7 (visto en clase: AES 128/192/256, cifrado simétrico).
- **Derivación de clave:** la clave escrita por el usuario NO se usa directo. Se deriva con **PBKDF2-HMAC-SHA256**, 10 000 iteraciones, salt aleatorio de 16 bytes, salida de 256 bits.
- **IV:** 16 bytes aleatorios por mensaje.
- **Lo que se guarda en Firestore** (colección `mensajes`, ID del documento = código corto):

```json
{
  "ciphertext": "base64...",
  "iv": "hex 32 chars",
  "salt": "hex 32 chars",
  "creadoEn": "serverTimestamp"
}
```

- **Detección de clave incorrecta:** al descifrar con clave errónea, el resultado no es UTF-8 válido o sale vacío → se muestra error. (Probado en Node: 0 falsos positivos en 200 intentos.)

### Limitaciones conocidas (mencionarlas en el informe, es parte del análisis)
- CBC **no autentica** el mensaje (no detecta manipulación del texto cifrado). Mejora posible: AES-GCM o HMAC. Fuera del alcance por simplicidad.
- La seguridad real depende de la **calidad de la clave** que escriba el usuario (clave débil = fácil de adivinar por fuerza bruta; conecta con la actividad de diccionario/fuerza bruta de la materia).
- La clave se comparte por un canal externo: es el problema clásico de **distribución de claves** del cifrado simétrico (solución real: cifrado asimétrico / PKI, visto en "Gestión de claves").
- Reglas de Firestore abiertas (modo demo): cualquiera con el código puede leer el texto cifrado. Es aceptable porque sin la clave no se puede descifrar.

### Código de referencia — `src/lib/cripto.ts`
Esta lógica está **probada en Node** con `crypto-js`; en la app solo cambia la fuente de aleatoriedad (`expo-crypto`). Verificar en Fase 2 que funciona en el iPhone.

```ts
import CryptoJS from 'crypto-js';
import * as ExpoCrypto from 'expo-crypto';

const ITERACIONES = 10000; // shortcut: si tarda en el iPhone, bajar a 5000 (o probar con más si va rápido)

const aHex = (bytes: Uint8Array) =>
  Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');

function derivarClave(clave: string, saltHex: string) {
  return CryptoJS.PBKDF2(clave, CryptoJS.enc.Hex.parse(saltHex), {
    keySize: 256 / 32,
    iterations: ITERACIONES,
    hasher: CryptoJS.algo.SHA256,
  });
}

export type Paquete = { ciphertext: string; iv: string; salt: string };

export function cifrar(texto: string, clave: string): Paquete {
  const salt = aHex(ExpoCrypto.getRandomBytes(16));
  const iv = aHex(ExpoCrypto.getRandomBytes(16));
  const enc = CryptoJS.AES.encrypt(texto, derivarClave(clave, salt), {
    iv: CryptoJS.enc.Hex.parse(iv),
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  return { ciphertext: enc.toString(), iv, salt };
}

// Devuelve el texto, o null si la clave es incorrecta o el dato está dañado
export function descifrar(p: Paquete, clave: string): string | null {
  try {
    const dec = CryptoJS.AES.decrypt(p.ciphertext, derivarClave(clave, p.salt), {
      iv: CryptoJS.enc.Hex.parse(p.iv),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    return dec.toString(CryptoJS.enc.Utf8) || null;
  } catch {
    return null;
  }
}
```

Test mínimo a dejar en el repo (`src/lib/cripto.test.ts` o un script): cifrar → descifrar con la misma clave devuelve el original; con otra clave devuelve `null`; dos cifrados del mismo texto dan `ciphertext` distinto.

## 6. Pantallas (solo 3)

1. **Inicio**: dos botones grandes, "Enviar mensaje secreto" y "Recibir mensaje".
2. **Enviar (lado A)**: campo mensaje (multilínea), campo clave (oculto, con botón mostrar/ocultar), botón "Cifrar y enviar". Tras enviar: muestra el **código**, el **texto cifrado** (para que se vea en la demo) y botón "Copiar código".
3. **Recibir (lado B)**: campo código, campo clave, botón "Descifrar". Muestra el texto cifrado descargado y, debajo, el mensaje descifrado o "Clave incorrecta".

Reglas de UI: validar campos vacíos, deshabilitar botón mientras procesa (indicador de carga), mensajes de error claros en español, diseño limpio sin librerías de UI extra.

## 7. Firebase

- Crear proyecto en Firebase Console → agregar app **Web** → copiar la config.
- Habilitar **Firestore** (región cercana, por ejemplo `us-east1`).
- Guardar la config en `.env` con prefijo `EXPO_PUBLIC_` (no subir `.env` a GitHub; incluir `.env.example` sin valores).
- Reglas para la demo (temporales, **cambiar después de la entrega**):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /mensajes/{id} {
      allow create: if request.resource.data.keys().hasAll(['ciphertext','iv','salt'])
                    && request.resource.data.ciphertext is string
                    && request.resource.data.ciphertext.size() < 5000;
      allow get: if true;
      allow list, update, delete: if false;
    }
  }
}
```

Con estas reglas se puede crear y leer **un** mensaje por su código, pero no listar, editar ni borrar. Es lo más simple que no deja la base completamente abierta.
- **Código corto:** 6 caracteres alfanuméricos en mayúsculas sin caracteres confusos (sin `0/O`, `1/I/L`). Se usa como ID del documento con `setDoc`; antes de crear, comprobar que no exista (si existe, generar otro). Con las reglas anteriores `get` de un documento inexistente funciona y devuelve vacío, así que la comprobación es posible.

## 8. Estructura de carpetas sugerida

```
cifrado-app/
├── app/                    # pantallas (expo-router)
│   ├── index.tsx           # Inicio
│   ├── enviar.tsx          # Lado A
│   └── recibir.tsx         # Lado B
├── src/
│   ├── lib/
│   │   ├── cripto.ts       # cifrar / descifrar
│   │   ├── cripto.test.ts  # test mínimo
│   │   └── firebase.ts     # init + guardar/leer mensaje
├── .env                    # NO subir a git
├── .env.example
├── CONTEXTO-Proyecto-Final-Cifrado.md   # este archivo
└── README.md
```

## 9. Plan por fases (confirmar al final de cada una)

**Fase 0 — Preparación**
- Crear carpeta, copiar este archivo, abrir en Antigravity.
- `npx create-expo-app@latest cifrado-app` (plantilla por defecto o en blanco; revisar versión de Expo Go instalada en el iPhone vs. SDK del proyecto: **deben coincidir**).
- Verificar que corre en Expo Go (`npx expo start`, escanear QR).
- ✅ Verificación: se ve la pantalla de inicio en el iPhone.

**Fase 1 — Cifrado local (sin Firebase)**
- Instalar `crypto-js`, `@types/crypto-js`, `expo-crypto`.
- Crear `cripto.ts` y probar cifrar/descifrar con un botón temporal.
- ✅ Verificación: cifra, descifra, y clave incorrecta muestra error. **Medir cuánto tarda PBKDF2 en el iPhone** (si pasa de ~1 s, bajar iteraciones).

**Fase 2 — Pantallas Enviar y Recibir (con datos en memoria)**
- Construir las 3 pantallas y el flujo, guardando el paquete en una variable local.
- ✅ Verificación: flujo completo A→B funcionando en un solo dispositivo.

**Fase 3 — Firebase**
- Instalar `firebase`, configurar `.env`, reglas, `guardarMensaje()` y `leerMensaje()`.
- Reemplazar la variable local por Firestore.
- ✅ Verificación: enviar desde la app, ver el documento (solo texto cifrado) en Firebase Console, recibir y descifrar con código + clave.

**Fase 4 — Pulido y demo**
- Manejo de errores (sin internet, código inexistente, campos vacíos), indicadores de carga, textos en español.
- Capturas de pantalla para el informe (ver sección 10).
- Ensayar la demo.

**Fase 5 — Informe y presentación** (ver sección 10 y 11)

## 10. Informe (Formato A)

Usar la plantilla del proyecto de Claude: `01 FORMATO PARA ACTIVIDADES PRÁCTIO-EXPERIMENTAL ACADÉMICO.docx`. Título: "ACTIVIDAD PRÁCTICO EXPERIMENTAL EN EL ENTORNO ACADÉMICO" + nombre del proyecto. Secciones en este orden:

1. Objetivos
2. Antecedentes / Escenario
3. Recursos necesarios
4. Planteamiento del problema
5. Pasos por realizar
6. Desarrollo (paso a paso con observaciones, resultados, análisis y `[CAPTURA: ...]`)
7. Conclusiones
8. Bibliografía (APA)

Capturas que conviene tomar durante el desarrollo:
- `[CAPTURA: pantalla Enviar con mensaje y clave]`
- `[CAPTURA: código generado y texto cifrado mostrado]`
- `[CAPTURA: documento en Firestore con solo ciphertext/iv/salt]`
- `[CAPTURA: pantalla Recibir con mensaje descifrado]`
- `[CAPTURA: error con clave incorrecta]`

Puntos de análisis a incluir (los valora un docente de seguridad): por qué AES reemplazó a DES; por qué la clave no se guarda; por qué se usa IV y salt aleatorios; qué es PBKDF2 y por qué no se usa la clave directa; el problema de distribución de claves en el cifrado simétrico y cómo lo resuelve la criptografía asimétrica/PKI; limitaciones (sección 5).

## 11. Presentación (Formato B)

Usar `FORMATO-PRESENTACIONES.pptx`. Estructura: Portada → Objetivo → Contenido (una idea por diapositiva) → Conclusión → Bibliografía.

Contenido sugerido (~8 diapositivas de contenido):
1. El problema: proteger un mensaje
2. Cifrado simétrico y AES (una clave para cifrar y descifrar)
3. Arquitectura de la app (diagrama A → Firestore → B)
4. Cómo se cifra: clave → PBKDF2 → AES-256 (+ salt e IV)
5. Qué guarda Firebase (y qué no)
6. **Demo en vivo**
7. Limitaciones y mejoras (GCM/HMAC, asimétrico)
8. Gestión de la clave (conexión con la clase)

## 12. Guion de la demo en vivo (2–3 min)

1. Mostrar Firebase Console con la colección vacía.
2. En la app, Enviar: mensaje "Hola profe, esto es secreto" + clave elegida → mostrar código y texto cifrado.
3. Actualizar Firebase Console: mostrar que solo hay texto ilegible.
4. Recibir: ingresar código + **clave incorrecta** → "Clave incorrecta".
5. Ingresar la clave correcta → aparece el mensaje.

Plan B si falla el internet: tener grabado un video corto de la demo funcionando y capturas listas.

## 13. Cronograma (hoy es 6-dic; entrega 15-dic)

| Día | Meta |
|---|---|
| 7–8 dic | Fases 0–2 (app local funcionando) |
| 9–10 dic | Fase 3 (Firebase) |
| 11 dic | Fase 4 (pulido, capturas, ensayo) |
| 12–13 dic | Informe |
| 13–14 dic | Presentación y ensayo final |
| 15 dic | Entrega / demo |

## 14. Reglas para el agente

- Código limpio, comentarios en **español**, simple. No agregar librerías, pantallas ni funciones que no estén en este documento sin preguntarme.
- Antes de instalar algo, indicar qué es y por qué se necesita.
- Si hay un error, **explicar la causa antes de dar la corrección**.
- Al final de cada fase: qué se hizo, cómo verificarlo, y esperar mi confirmación.
- Verificar versiones de librerías y compatibilidad con Expo Go (SDK) en vez de asumir; en caso de conflicto, avisarme.
- Nunca subir `.env` ni claves a GitHub.
- Debo poder **explicar y defender cada parte** del código en la sustentación: explícame lo esencial de cada archivo.

## 15. Checklist de entrega

- [ ] App corre en Expo Go y completa el flujo A→B
- [ ] Clave incorrecta muestra error claro
- [ ] Firestore solo guarda ciphertext, iv y salt
- [ ] Reglas de Firestore revisadas
- [ ] `.env` fuera de git, `.env.example` incluido
- [ ] Repositorio en GitHub (forecalde-eng) con README
- [ ] Informe en Formato A (datos fijos correctos, capturas, APA)
- [ ] Presentación en Formato B
- [ ] Demo ensayada + Plan B (video/capturas)
- [ ] Fecha de entrega confirmada con el docente

## 16. Bibliografía base (verificar y completar en APA)

- Material de clase del ITQ: *Algoritmos simétricos y DES*; *Advanced Encryption Standard (AES) y Message Digest 5 (MD5)*; *Gestión de claves y certificados digitales*.
- NIST. (2001). *Advanced Encryption Standard (AES)* (FIPS PUB 197).
- Documentación oficial: Expo, Firebase (Firestore), crypto-js.
