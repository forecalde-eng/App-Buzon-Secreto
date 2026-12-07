import { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { normalizarCodigo } from '@/lib/codigo';
import { descifrar } from '@/lib/cripto';
import { leerMensaje } from '@/lib/repositorio';

// [UI-04, UI-05] Pantalla 3: Recibir y descifrar mensaje (Lado B)
export default function RecibirScreen() {
  const [codigo, setCodigo] = useState('');
  const [clave, setClave] = useState('');
  const [mostrarClave, setMostrarClave] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ciphertextDescargado, setCiphertextDescargado] = useState<string | null>(null);
  const [mensajeDescifrado, setMensajeDescifrado] = useState<string | null>(null);
  const [claveIncorrecta, setClaveIncorrecta] = useState(false);

  async function manejarDescifrar() {
    setError(null);
    setClaveIncorrecta(false);
    setMensajeDescifrado(null);
    setCiphertextDescargado(null);

    const codigoLimpio = normalizarCodigo(codigo);
    if (!codigoLimpio) {
      setError('Ingresa el código del mensaje.');
      return;
    }

    if (clave.length === 0) {
      setError('Ingresa la clave secreta.');
      return;
    }

    Keyboard.dismiss();
    setProcesando(true);

    try {
      const paquete = await leerMensaje(codigoLimpio);

      if (!paquete) {
        setError('No se encontró ningún mensaje con ese código.');
        return;
      }

      // Mostramos el texto cifrado recuperado para evidenciar que el almacén solo guarda datos cifrados
      setCiphertextDescargado(paquete.ciphertext);

      // Cede un instante al hilo de UI para que el indicador de carga se muestre antes de PBKDF2
      await new Promise((resolve) => setTimeout(resolve, 50));

      const textoPlano = descifrar(paquete, clave);
      if (textoPlano === null) {
        setClaveIncorrecta(true);
      } else {
        setMensajeDescifrado(textoPlano);
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Ocurrió un error al consultar o descifrar el mensaje.'
      );
    } finally {
      setProcesando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.contenedor}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.descripcion}>
          Ingresa el código y la clave secreta que recibiste para descifrar el mensaje en tu
          dispositivo.
        </Text>

        <View style={styles.campo}>
          <Text style={styles.etiqueta}>Código del mensaje</Text>
          <TextInput
            style={[styles.input, styles.inputCodigo]}
            placeholder="Ej. K7P2QX"
            placeholderTextColor="#94A3B8"
            value={codigo}
            onChangeText={(texto) => setCodigo(texto.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={10}
            editable={!procesando}
          />
        </View>

        <View style={styles.campo}>
          <Text style={styles.etiqueta}>Clave secreta</Text>
          <View style={styles.filaClave}>
            <TextInput
              style={[styles.input, styles.inputClave]}
              placeholder="Escribe la clave para descifrar"
              placeholderTextColor="#94A3B8"
              value={clave}
              onChangeText={setClave}
              secureTextEntry={!mostrarClave}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!procesando}
            />
            <Pressable
              style={styles.botonMostrar}
              onPress={() => setMostrarClave((prev) => !prev)}
              disabled={procesando}
            >
              <Text style={styles.textoMostrar}>
                {mostrarClave ? 'Ocultar' : 'Mostrar'}
              </Text>
            </Pressable>
          </View>
        </View>

        {error ? (
          <View style={styles.alertaError}>
            <Text style={styles.textoError}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          style={[styles.botonAccion, procesando && styles.botonDeshabilitado]}
          onPress={manejarDescifrar}
          disabled={procesando}
        >
          {procesando ? (
            <View style={styles.filaCarga}>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={styles.textoBotonAccion}>Descifrando...</Text>
            </View>
          ) : (
            <Text style={styles.textoBotonAccion}>Descifrar</Text>
          )}
        </Pressable>

        {ciphertextDescargado ? (
          <View style={styles.tarjetaCiphertext}>
            <Text style={styles.etiquetaCiphertext}>Texto cifrado recuperado:</Text>
            <Text style={styles.textoCiphertext} selectable>
              {ciphertextDescargado}
            </Text>
          </View>
        ) : null}

        {claveIncorrecta ? (
          <View style={styles.alertaError}>
            <Text style={styles.tituloErrorClave}>Clave incorrecta</Text>
            <Text style={styles.textoError}>
              No se pudo descifrar el mensaje con esa clave. Verifica e intenta de nuevo.
            </Text>
          </View>
        ) : null}

        {mensajeDescifrado !== null ? (
          <View style={styles.tarjetaExito}>
            <Text style={styles.tituloExito}>Mensaje descifrado</Text>
            <Text style={styles.textoMensaje} selectable>
              {mensajeDescifrado}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contenedor: {
    flexGrow: 1,
    padding: 20,
    gap: 16,
  },
  descripcion: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  campo: {
    gap: 6,
  },
  etiqueta: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0F172A',
  },
  inputCodigo: {
    fontFamily: 'Courier',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 3,
  },
  filaClave: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputClave: {
    flex: 1,
  },
  botonMostrar: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
  },
  textoMostrar: {
    color: '#1E293B',
    fontWeight: '600',
    fontSize: 14,
  },
  alertaError: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 14,
    gap: 4,
  },
  tituloErrorClave: {
    color: '#991B1B',
    fontSize: 16,
    fontWeight: '700',
  },
  textoError: {
    color: '#B91C1C',
    fontSize: 14,
    fontWeight: '500',
  },
  botonAccion: {
    backgroundColor: '#1D4ED8',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.7,
  },
  filaCarga: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textoBotonAccion: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  tarjetaCiphertext: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  etiquetaCiphertext: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  textoCiphertext: {
    fontFamily: 'Courier',
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
  },
  tarjetaExito: {
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#86EFAC',
    gap: 8,
  },
  tituloExito: {
    fontSize: 15,
    fontWeight: '700',
    color: '#166534',
  },
  textoMensaje: {
    fontSize: 18,
    color: '#0F172A',
    lineHeight: 26,
  },
});
