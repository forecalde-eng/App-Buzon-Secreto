# SPEC-03 — Persistencia y Reglas en Firebase Firestore

- **Archivos objetivo:**
  - `cifrado-app/src/lib/firebase.ts`
  - `cifrado-app/.env` (local, excluido de Git)
  - `cifrado-app/.env.example` (versionado, sin secretos)
- **Estado:** Completada y verificada extremo a extremo en iPhone físico y Firebase Console (2026-12-07)
- **Última actualización:** 2026-12-07

---

## 1. Requisitos de backend y datos (`FB`)

| ID | Requisito | Especificación exacta | Estado |
|---|---|---|---|
| `FB-01` | Configuración segura | Inicializar Firebase (SDK web modular `firebase`, sin Auth) leyendo variables `EXPO_PUBLIC_FIREBASE_*` desde `cifrado-app/.env`. Mantener `cifrado-app/.env.example` con las claves vacías. Nunca versionar `.env`. | Completado ✅ (`.env` ignorado por Git y validado en vivo) |
| `FB-02` | Esquema de Firestore | Colección `mensajes`, ID del documento = código corto de 6 caracteres. Campos exactos: `ciphertext` (string Base64), `iv` (string hex 32 chars), `salt` (string hex 32 chars), `creadoEn` (`serverTimestamp()`). Prohibido almacenar la clave o el mensaje original. | Completado ✅ (verificado en Firebase Console con `N4QWBG`) |
| `FB-03` | Reglas de seguridad Firestore | Aplicar las reglas temporales definidas abajo: permite crear si trae `ciphertext`, `iv`, `salt` y `ciphertext.size() < 5000`; permite `get` individual por código; prohíbe `list`, `update` y `delete`. **Recordatorio obligatorio:** deshabilitar/restringir después de la entrega. | Completado ✅ |
| `FB-04` | Guardado sin colisiones | `guardarMensajeFirestore(paquete)` genera un código corto, verifica con `getDoc` que el documento no exista (hasta 5 intentos si hay colisión) y escribe con `setDoc`. | Completado ✅ (`N4QWBG` creado en Firestore) |
| `FB-05` | Lectura por código | `leerMensajeFirestore(codigo)` normaliza el código, ejecuta `getDoc(doc(db, 'mensajes', codigo))`, y devuelve `Paquete` si existe y es válido, o `null` si no existe. | Completado ✅ (`N4QWBG` leído y descifrado) |
| `FB-06` | Manejo de errores claros | Traducir errores técnicos de red/permisos/tamaño a mensajes entendibles en español en la UI (ej. sin conexión a internet, mensaje demasiado largo, configuración faltante). | Completado ✅ (implementado y verificado para código inexistente/validaciones; caché offline observada en Modo Avión) |

---

## 2. Variables de entorno (`cifrado-app/.env.example`)

```env
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

---

## 3. Esquema del documento en Firestore

Ruta: `mensajes/{CODIGO}` (ejemplo: `mensajes/K7P2QX`)

```json
{
  "ciphertext": "U2FsdGVkX1... (base64)",
  "iv": "32 caracteres hexadecimales",
  "salt": "32 caracteres hexadecimales",
  "creadoEn": "<Firestore serverTimestamp>"
}
```

---

## 4. Reglas de Firestore (modo demo)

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

### Validación preventiva en cliente
Antes de subir a Firestore, verificar que `paquete.ciphertext.length < 5000` para mostrar un error amigable en español en lugar de un rechazo genérico de permisos.

---

## 5. Dependencia requerida (a confirmar antes de Fase 3)

- `firebase`: SDK web modular para Firestore (`firebase/app` y `firebase/firestore`).

---

## 6. Trazabilidad y verificación

| ID | Archivo | Criterio de aceptación | Estado |
|---|---|---|---|
| `FB-01` | `src/lib/firebase.ts`, `.env.example`, `.gitignore` | `git check-ignore` + conexión real con `buzon-secreto-itq` ✅ | Completado ✅ |
| `FB-02` | `src/lib/firebase.ts` | Verificado en Firebase Console (`mensajes/N4QWBG`: solo `ciphertext`, `iv`, `salt`, `creadoEn`) ✅ | Completado ✅ |
| `FB-03` | Reglas en Firebase Console | Publicadas en `buzon-secreto-itq` ✅ | Completado ✅ |
| `FB-04` | `src/lib/firebase.ts` (`guardarMensajeFirestore`) | Documento `N4QWBG` guardado en Firestore ✅ | Completado ✅ |
| `FB-05` | `src/lib/firebase.ts` (`leerMensajeFirestore`) | `N4QWBG` leído desde Firestore con clave errónea y correcta ✅ | Completado ✅ |
| `FB-06` | `src/lib/firebase.ts`, `enviar.tsx`, `recibir.tsx` | Mensajes en español implementados y verificados (`traducirErrorFirebase`) ✅ | Completado ✅ |
