// [CRIP-06] Pruebas automatizadas del motor criptográfico en Node (sin dependencias externas)
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { registerHooks } from 'node:module';
import test from 'node:test';

// En Node sustituimos únicamente `expo-crypto` por `node:crypto` (en el iPhone se usa `expo-crypto` nativo)
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'expo-crypto') {
      return { shortCircuit: true, url: 'mock:expo-crypto' };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'mock:expo-crypto') {
      return {
        shortCircuit: true,
        format: 'module',
        source: `
          import { randomBytes } from 'node:crypto';
          export function getRandomBytes(count) {
            return new Uint8Array(randomBytes(count));
          }
        `,
      };
    }
    return nextLoad(url, context);
  },
});

const { cifrar, descifrar } = await import('./cripto.ts');

test('CRIP-01/04: cifrar y descifrar con la misma clave devuelve el texto original', () => {
  const mensaje = 'Hola profe, esto es secreto';
  const clave = 'MiClaveSegura2026!';
  const paquete = cifrar(mensaje, clave);

  assert.equal(paquete.iv.length, 32);
  assert.equal(paquete.salt.length, 32);
  assert.ok(paquete.ciphertext.length > 0);
  assert.equal(descifrar(paquete, clave), mensaje);
});

test('CRIP-05: descifrar con clave incorrecta devuelve null (50 intentos)', () => {
  const paquete = cifrar('Mensaje confidencial ITQ', 'clave-correcta');

  for (let i = 0; i < 50; i += 1) {
    const resultado = descifrar(paquete, `clave-incorrecta-${i}`);
    assert.equal(resultado, null);
  }
});

test('CRIP-05: descifrar un paquete dañado devuelve null sin lanzar excepción', () => {
  const paquete = cifrar('Mensaje de prueba', 'clave123');
  const dañado = { ...paquete, ciphertext: 'texto-invalido-no-base64!!!' };
  assert.equal(descifrar(dañado, 'clave123'), null);
});

test('CRIP-03: dos cifrados del mismo texto producen ciphertext, iv y salt distintos', () => {
  const texto = 'Mismo mensaje repetido';
  const clave = 'MismaClave';

  const primero = cifrar(texto, clave);
  const segundo = cifrar(texto, clave);

  assert.notEqual(primero.salt, segundo.salt);
  assert.notEqual(primero.iv, segundo.iv);
  assert.notEqual(primero.ciphertext, segundo.ciphertext);
  assert.equal(descifrar(primero, clave), texto);
  assert.equal(descifrar(segundo, clave), texto);
});

test('CRIP-06: soporta caracteres UTF-8 (tildes, ñ, signos y emojis)', () => {
  const mensaje = '¡Seguridad Informática en el ITQ! Diseño, ñandú y cifrado 🔐🇪🇨';
  const clave = 'ClávéÑ2026🔐';
  const paquete = cifrar(mensaje, clave);

  assert.equal(descifrar(paquete, clave), mensaje);
  assert.equal(descifrar(paquete, 'otra-clave'), null);
  assert.equal(randomBytes(16).length, 16);
});
