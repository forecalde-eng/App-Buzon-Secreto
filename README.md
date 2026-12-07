# Buzón Secreto — App Móvil de Cifrado y Descifrado

Aplicación móvil desarrollada con **React Native + Expo (TypeScript)** y **Firebase Firestore** como proyecto final de la asignatura **Seguridad Informática** (ITQ — Quinto nivel, Carrera de Desarrollo de Software).

- **Estudiante:** Fausto Omar Recalde (`forecalde-eng`)
- **Docente:** M.Sc. Diego Ortega Garcés
- **Metodología:** Spec-Driven Development (**Spec-Anchored**) con trazabilidad completa en [`specs/`](./specs/) y [`bitacora/BITACORA.md`](./bitacora/BITACORA.md).

---

## ¿Cómo funciona?

```text
LADO A (Emisor)                          FIRESTORE                         LADO B (Receptor)
───────────────                          ─────────                         ─────────────────
1. Escribe mensaje + clave
2. Cifra localmente (AES-256-CBC)
3. Sube SOLO el paquete cifrado  ──────► mensajes/{CODIGO}
4. Muestra código corto (6 chars)
5. Comparte código y clave por
   un canal externo (voz, chat)
                                                                           6. Ingresa código + clave
                                         ◄───────────────────────────────  7. Descarga paquete cifrado
                                                                           8. Descifra localmente
                                                                           9. Muestra el mensaje
```

### Garantías de diseño
- **La clave nunca se guarda ni se envía a Firebase:** permanece exclusivamente en memoria durante el cifrado/descifrado y se comparte por un canal externo.
- **Firestore solo almacena datos cifrados:** cada documento `mensajes/{CODIGO}` contiene únicamente `ciphertext`, `iv`, `salt` y `creadoEn`.
- **Rechazo seguro de clave incorrecta:** con una clave errónea, la app muestra `"Clave incorrecta"` y no revela información del mensaje.

---

## Diseño criptográfico

- **Cifrado simétrico:** AES-256 en modo CBC con relleno PKCS7 (`crypto-js`).
- **Derivación de clave:** PBKDF2-HMAC-SHA256 (`10 000` iteraciones, `salt` aleatorio de 16 bytes, clave derivada de 256 bits).
- **Aleatoriedad segura:** `salt` (16 bytes) e `iv` (16 bytes) se generan en **cada cifrado** con `expo-crypto` (`getRandomBytes`), evitando el generador interno no nativo de `crypto-js`.
- **Verificación de clave incorrecta:** prefijo interno verificable (`BUZON1:`) antes de cifrar para evitar falsos positivos accidentales en el desempaquetado PKCS7 de `crypto-js`.
- **Limitaciones conocidas:** AES-CBC brinda confidencialidad pero no autenticación de integridad contra manipulación activa del texto cifrado (mejora futura: AES-GCM o Encrypt-then-MAC con HMAC-SHA256); la seguridad depende de la fortaleza de la clave elegida por el usuario y del canal externo usado para compartirla (problema clásico de distribución de claves en cifrado simétrico).

---

## Estructura del repositorio

```text
App-Buzon-Secreto/
├── specs/                           # Especificaciones ancladas (fuente de verdad)
│   ├── 00-arquitectura-y-reglas.md
│   ├── 01-criptografia.md
│   ├── 02-ui-y-flujos.md
│   └── 03-firebase-y-datos.md
├── bitacora/
│   └── BITACORA.md                  # Diario técnico, decisiones, mediciones y errores
├── Documentos/
│   └── CONTEXTO-Proyecto-Final-Cifrado.md
└── cifrado-app/                     # Aplicación Expo (SDK 58 + TypeScript)
    ├── src/
    │   ├── app/                     # 3 pantallas (expo-router)
    │   │   ├── _layout.tsx
    │   │   ├── index.tsx            # Inicio
    │   │   ├── enviar.tsx           # Lado A (Emisor)
    │   │   └── recibir.tsx          # Lado B (Receptor)
    │   └── lib/
    │       ├── cripto.ts            # Motor AES-256-CBC + PBKDF2-SHA256
    │       ├── cripto.test.ts       # Pruebas automatizadas en Node
    │       ├── codigo.ts            # Generador de códigos cortos (6 chars sin 0/O/1/I/L)
    │       ├── firebase.ts          # Cliente modular Firestore + manejo de errores
    │       └── repositorio.ts       # Interfaz de persistencia desacoplada
    └── .env.example                 # Plantilla de variables de entorno (sin secretos)
```

---

## Cómo ejecutar el proyecto

### 1. Instalar dependencias
```bash
cd cifrado-app
npm install
```

### 2. Configurar Firebase (`.env`)
Copia `.env.example` a `.env` dentro de `cifrado-app/` y completa los 6 valores de tu app Web en Firebase Console:

```bash
cp .env.example .env
```

> Nunca subas `.env` al repositorio (está protegido en `.gitignore`).

### 3. Reglas de Firestore (modo demo)
```javascript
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

### 4. Ejecutar en Expo Go (iPhone / Android)
```bash
npx expo start -c
```
Escanea el código QR con **Expo Go** (SDK 58).

### 5. Correr pruebas del motor criptográfico
```bash
npm run test:cripto
```
