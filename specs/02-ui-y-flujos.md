# SPEC-02 — Interfaz de Usuario, Flujos y Códigos Cortos

- **Archivos objetivo:**
  - `cifrado-app/src/app/_layout.tsx`
  - `cifrado-app/src/app/index.tsx`
  - `cifrado-app/src/app/enviar.tsx`
  - `cifrado-app/src/app/recibir.tsx`
  - `cifrado-app/src/lib/codigo.ts`
  - `cifrado-app/src/lib/repositorio.ts`
- **Estado:** Completada y verificada en iPhone físico (2026-12-07)
- **Última actualización:** 2026-12-07

---

## 1. Requisitos de pantallas y UX (`UI`)

| ID | Pantalla / Módulo | Requisitos exactos | Estado |
|---|---|---|---|
| `UI-01` | Navegación (`_layout.tsx`) | Stack simple de `expo-router` con exactamente 3 pantallas: **Inicio**, **Enviar mensaje** y **Recibir mensaje**. Títulos claros en español y botón atrás nativo. | Completado ✅ |
| `UI-02` | Inicio (`index.tsx`) | Presenta el nombre de la app (**Buzón Secreto**), breve descripción de qué hace y dos botones grandes principales: **"Enviar mensaje secreto"** (navega a `/enviar`) y **"Recibir mensaje"** (navega a `/recibir`). | Completado ✅ |
| `UI-03` | Enviar — Lado A (`enviar.tsx`) | 1) Campo **Mensaje** (multilínea). 2) Campo **Clave secreta** (`secureTextEntry` por defecto) con botón **Mostrar / Ocultar**. 3) Botón **"Cifrar y enviar"**. 4) Al completarse: muestra tarjeta de resultado con el **código corto** grande y legible, el **texto cifrado (`ciphertext`)** visible para la demo, y botón **"Copiar código"** con confirmación visual ("Código copiado"). | Completado ✅ |
| `UI-04` | Recibir — Lado B (`recibir.tsx`) | 1) Campo **Código del mensaje** (auto-mayúsculas, recorta espacios). 2) Campo **Clave secreta** (`secureTextEntry` por defecto) con botón **Mostrar / Ocultar**. 3) Botón **"Descifrar"**. 4) Al completarse: muestra el **texto cifrado descargado** (para evidencia visual en la demo) y debajo el **mensaje descifrado** o el mensaje de error **"Clave incorrecta"**. | Completado ✅ |
| `UI-05` | Reglas transversales de UX | Validar campos vacíos antes de procesar; deshabilitar el botón de acción mientras procesa y mostrar indicador de carga (`ActivityIndicator`); mensajes claros en español; `ScrollView` / `KeyboardAvoidingView` para que el teclado del iPhone no tape botones ni resultados; sin librerías de UI extra. | Completado ✅ |
| `UI-06` | Repositorio desacoplado (`repositorio.ts`) | Exponer `guardarMensaje(paquete: Paquete): Promise<string>` (devuelve el código corto) y `leerMensaje(codigo: string): Promise<Paquete \| null>`. En Fase 2 usa un `Map` en memoria; en Fase 3 delega a `firebase.ts` sin modificar las pantallas. | Completado ✅ (memoria local) |
| `UI-07` | Código corto (`codigo.ts`) | Generar códigos de **6 caracteres** usando el alfabeto sin caracteres ambiguos `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (excluye `0`, `O`, `1`, `I`, `L`) con bytes aleatorios de `expo-crypto`. Incluir helper `normalizarCodigo(entrada: string): string` (`trim().toUpperCase()`). | Completado ✅ |

---

## 2. Estados y validaciones por pantalla

### Pantalla Enviar (`src/app/enviar.tsx`)
- **Validaciones antes de cifrar:**
  - Si `mensaje.trim()` está vacío → mostrar `"Escribe un mensaje para cifrar."`
  - Si `clave.length === 0` → mostrar `"Ingresa una clave secreta."`
- **Durante el proceso:**
  - Botón deshabilitado + texto `"Cifrando y enviando..."` + `ActivityIndicator`.
  - Nota técnica: ceder un breve tick al hilo de UI (ej. `setTimeout` de 0–50 ms) antes de ejecutar PBKDF2 síncrono, para que el indicador de carga alcance a pintarse en el iPhone.
- **Resultado exitoso:**
  - Mostrar código corto (ej. `K7P2QX`), botón **"Copiar código"** y bloque con el `ciphertext` (recortable o desplazable si es largo).
  - Botón secundario opcional **"Nuevo mensaje"** para limpiar el formulario de forma limpia entre pruebas de la demo.

### Pantalla Recibir (`src/app/recibir.tsx`)
- **Validaciones antes de consultar/descifrar:**
  - Si `normalizarCodigo(codigo)` está vacío → mostrar `"Ingresa el código del mensaje."`
  - Si `clave.length === 0` → mostrar `"Ingresa la clave secreta."`
- **Resultados posibles:**
  - Código no existe → `"No se encontró ningún mensaje con ese código."`
  - Código existe + clave incorrecta → mostrar texto cifrado descargado + error rojo claro `"Clave incorrecta. No se pudo descifrar el mensaje."`
  - Código existe + clave correcta → mostrar texto cifrado descargado + tarjeta destacada con el mensaje descifrado.

---

## 3. Dependencia opcional (a confirmar antes de Fase 2)

- `expo-clipboard`: paquete oficial de Expo para el botón **"Copiar código"** en `enviar.tsx`.

---

## 4. Trazabilidad y verificación

| ID | Archivo | Criterio de aceptación en iPhone | Estado |
|---|---|---|---|
| `UI-01` | `cifrado-app/src/app/_layout.tsx` | Navega ida y vuelta entre Inicio, Enviar y Recibir sin errores | Completado ✅ |
| `UI-02` | `cifrado-app/src/app/index.tsx` | Dos botones claros y accesibles | Completado ✅ |
| `UI-03` | `cifrado-app/src/app/enviar.tsx` | Cifra, muestra código + `ciphertext` y copia al portapapeles | Completado ✅ |
| `UI-04` | `cifrado-app/src/app/recibir.tsx` | Descifra con clave correcta y muestra `"Clave incorrecta"` con clave errónea | Completado ✅ |
| `UI-05` | `enviar.tsx`, `recibir.tsx` | Campos vacíos bloqueados, spinner visible, teclado manejado en iPhone | Completado ✅ |
| `UI-06` | `cifrado-app/src/lib/repositorio.ts` | Misma firma en Fase 2 (memoria) y Fase 3 (Firestore) | Completado ✅ (memoria) |
| `UI-07` | `cifrado-app/src/lib/codigo.ts` | Siempre 6 caracteres válidos sin `0/O/1/I/L` | Completado ✅ |
