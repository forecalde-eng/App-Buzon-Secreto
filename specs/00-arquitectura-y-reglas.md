# SPEC-00 — Arquitectura, Alcance y Reglas Spec-Anchored

- **Proyecto:** Buzón Secreto (App móvil de cifrado y descifrado de mensajes)
- **Contexto académico:** Seguridad Informática — Quinto nivel — Desarrollo de Software — ITQ
- **Estudiante:** Fausto Omar Recalde (`forecalde-eng`)
- **Docente:** M.Sc. Diego Ortega Garcés
- **Estado:** Activa (Fuente de verdad)
- **Última actualización:** 2026-12-07

---

## 1. Objetivo y principio rector

Construir una aplicación móvil sencilla, estable y demostrable en vivo (2–3 minutos) donde:
- **Lado A (Emisor)** cifra un mensaje localmente con una clave simétrica escrita por el usuario, sube **únicamente** el paquete cifrado a Firestore y obtiene un código corto.
- **Lado B (Receptor)** ingresa el código corto y la clave recibidos por un canal externo, descarga el paquete cifrado y lo descifra localmente.

> **Prioridad absoluta:** Simplicidad, estabilidad y defensa técnica clara. No agregar pantallas, funciones ni librerías fuera de especificación.

---

## 2. Stack y decisiones ancladas (`ARQ`)

| ID | Requisito arquitectónico | Detalle | Estado |
|---|---|---|---|
| `ARQ-01` | Plataforma y lenguaje | React Native (`0.88.1`) con **Expo** (`~58.1.1`) y **TypeScript** (`~6.0.3`), ejecutable en **Expo Go** sobre iPhone físico (`SDK 58.0.0`). | Completado (verificado en iPhone) |
| `ARQ-02` | Estructura de repositorio | Monorepo ligero en `App-Buzon-Secreto/` con `specs/`, `bitacora/`, `Documentos/` y la app Expo en `cifrado-app/`. Pantallas `expo-router` en `cifrado-app/src/app/` (convención oficial de la plantilla `default@sdk-58`). | Completado |
| `ARQ-03` | Navegación mínima | Usar `expo-router` (`~58.0.34`) incluido en la plantilla de Expo, limitado estrictamente a 3 pantallas (`src/app/index.tsx`, `src/app/enviar.tsx`, `src/app/recibir.tsx`). | Completado ✅ |
| `ARQ-04` | Sin librerías UI externas | Estilos nativos con `StyleSheet` de React Native para evitar conflictos de dependencias y mantener el código fácil de explicar. | Completado ✅ |
| `ARQ-05` | Separación de almacenamiento | Las pantallas consumen `src/lib/repositorio.ts` (`guardarMensaje` / `leerMensaje`), permitiendo trabajar en memoria en Fase 2 y conectar Firestore en Fase 3 sin cambiar la UI. | Completado ✅ (Firestore conectado sin tocar pantallas) |
| `ARQ-06` | Principio de secreto local | La clave del usuario y el texto plano **nunca** se envían a Firebase, **nunca** se persisten en disco y **nunca** se imprimen en `console.log`. | Completado ✅ (auditado en Fase 4) |
| `ARQ-07` | Seguridad de credenciales | Configuración de Firebase en `cifrado-app/.env` (excluido en `.gitignore`) + plantilla pública `cifrado-app/.env.example` sin valores. | Completado ✅ |

---

## 3. Reglas de gobierno Spec-Anchored

1. **Fuente de verdad:** Ningún cambio funcional, criptográfico o de datos entra al código sin estar reflejado en `specs/`.
2. **Anclaje en código:** Cada archivo fuente clave incluye comentarios breves en español referenciando los IDs de spec que implementa (ej. `// [CRIP-02]`).
3. **Cero drift:** Si una prueba real en el iPhone obliga a ajustar un parámetro (por ejemplo, iteraciones de PBKDF2 o versión de paquete), se actualiza **primero** la spec correspondiente, se registra el motivo en `bitacora/BITACORA.md` y luego se modifica el código.
4. **Política de dependencias:** Antes de instalar cualquier paquete, documentar qué es, su versión compatible con Expo Go y por qué es indispensable, y esperar confirmación explícita.
5. **Política de errores:** Ante cualquier fallo, explicar primero la causa raíz antes de aplicar la solución y registrarlo en `bitacora/BITACORA.md`.
6. **Puerta de fase:** Cada fase cierra con resumen entendible para sustentación, pasos de verificación ejecutados y confirmación explícita del usuario.

---

## 4. Índice de especificaciones

| Archivo | Dominio | Prefijo de IDs |
|---|---|---|
| `specs/00-arquitectura-y-reglas.md` | Arquitectura general, stack y gobierno SDD | `ARQ-xx` |
| `specs/01-criptografia.md` | AES-256-CBC, PBKDF2-SHA256, aleatoriedad y pruebas | `CRIP-xx` |
| `specs/02-ui-y-flujos.md` | Pantallas, estados, validaciones y códigos cortos | `UI-xx` |
| `specs/03-firebase-y-datos.md` | Esquema Firestore, reglas, variables `.env` y errores | `FB-xx` |

---

## 5. Mapa maestro de trazabilidad

| Spec | Archivos de código objetivo | Verificación principal | Fase | Estado |
|---|---|---|---|---|
| `ARQ-01..07` | `.gitignore`, `cifrado-app/package.json`, `README.md` | Compila en Expo Go (iPhone), auditoría Git/seguridad ✅ | 0A / 0B / 4 | Completado ✅ |
| `CRIP-01..06` | `cifrado-app/src/lib/cripto.ts`, `cripto.test.ts` | Tests automatizados (5/5 ✅) + iPhone (788 ms / 749 ms ✅) | 1 | Completado ✅ |
| `UI-01..07` | `src/app/index.tsx`, `enviar.tsx`, `recibir.tsx`, `src/lib/codigo.ts`, `repositorio.ts` | Flujo completo A → B en memoria en iPhone ✅ | 2 | Completado ✅ |
| `FB-01..06` | `cifrado-app/src/lib/firebase.ts`, `.env`, `.env.example` | Documento cifrado `N4QWBG` en Firebase Console + recepción/descifrado en iPhone ✅ | 3 | Completado ✅ |
