import * as Clipboard from 'expo-clipboard';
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

import { cifrar } from '@/lib/cripto';
import { guardarMensaje } from '@/lib/repositorio';

type ResultadoEnvio = {
  codigo: string;
  ciphertext: string;
};

// [UI-03, UI-05] Pantalla 2: Enviar mensaje secreto (Lado A)
export default function EnviarScreen() {
  const [mensaje, setMensaje] = useState('');
  const [clave, setClave] = useState('');
  const [mostrarClave, setMostrarClave] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoEnvio | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function manejarEnviar() {
    setError(null);
    setCopiado(false);

    if (!mensaje.trim()) {
      setError('Escribe un mensaje para cifrar.');
      return;
    }

    if (clave.length === 0) {
      setError('Ingresa una clave secreta.');
      return;
    }

    Keyboard.dismiss();
    setProcesando(true);
    setResultado(null);

    try {
      // Cede un instante al hilo de UI para que el indicador de carga se muestre antes de PBKDF2
      await new Promise((resolve) => setTimeout(resolve, 50));

      const paquete = cifrar(mensaje, clave);
      const codigo = await guardarMensaje(paquete);

      setResultado({
        codigo,
        ciphertext: paquete.ciphertext,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Ocurrió un error al cifrar o enviar el mensaje.'
      );
    } finally {
      setProcesando(false);
    }
  }

  async function copiarCodigo() {
    if (!resultado) return;
    await Clipboard.setStringAsync(resultado.codigo);
    setCopiado(true);
  }

  function limpiarFormulario() {
    setMensaje('');
    setClave('');
    setMostrarClave(false);
    setError(null);
    setResultado(null);
    setCopiado(false);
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
          Tu mensaje se cifra localmente con AES-256 antes de guardarse. La clave nunca se
          envía.
        </Text>

        <View style={styles.campo}>
          <Text style={styles.etiqueta}>Mensaje secreto</Text>
          <TextInput
            style={[styles.input, styles.inputMultilinea]}
            placeholder="Escribe aquí el mensaje que deseas proteger..."
            placeholderTextColor="#94A3B8"
            value={mensaje}
            onChangeText={setMensaje}
            multiline
            textAlignVertical="top"
            editable={!procesando}
          />
        </View>

        <View style={styles.campo}>
          <Text style={styles.etiqueta}>Clave secreta</Text>
          <View style={styles.filaClave}>
            <TextInput
              style={[styles.input, styles.inputClave]}
              placeholder="Escribe una clave para cifrar"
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
          onPress={manejarEnviar}
          disabled={procesando}
        >
          {procesando ? (
            <View style={styles.filaCarga}>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={styles.textoBotonAccion}>Cifrando y enviando...</Text>
            </View>
          ) : (
            <Text style={styles.textoBotonAccion}>Cifrar y enviar</Text>
          )}
        </Pressable>

        {resultado ? (
          <View style={styles.tarjetaResultado}>
            <Text style={styles.tituloResultado}>Mensaje cifrado y listo</Text>
            <Text style={styles.etiquetaResultado}>Código para el receptor:</Text>

            <View style={styles.cajaCodigo}>
              <Text style={styles.textoCodigo}>{resultado.codigo}</Text>
            </View>

            <Pressable style={styles.botonCopiar} onPress={copiarCodigo}>
              <Text style={styles.textoBotonCopiar}>
                {copiado ? '¡Código copiado!' : 'Copiar código'}
              </Text>
            </Pressable>

            <Text style={styles.etiquetaResultado}>
              Texto cifrado enviado (ilegible sin la clave):
            </Text>
            <View style={styles.cajaCiphertext}>
              <Text style={styles.textoCiphertext} selectable>
                {resultado.ciphertext}
              </Text>
            </View>

            <Text style={styles.ayudaFinal}>
              Comparte el código y la clave con el receptor por un canal externo.
            </Text>

            <Pressable style={styles.botonNuevo} onPress={limpiarFormulario}>
              <Text style={styles.textoBotonNuevo}>Nuevo mensaje</Text>
            </Pressable>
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
  inputMultilinea: {
    minHeight: 110,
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
    padding: 12,
  },
  textoError: {
    color: '#B91C1C',
    fontSize: 14,
    fontWeight: '600',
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
  tarjetaResultado: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 10,
  },
  tituloResultado: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  etiquetaResultado: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginTop: 4,
  },
  cajaCodigo: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#93C5FD',
  },
  textoCodigo: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 6,
    color: '#1D4ED8',
    fontFamily: 'Courier',
  },
  botonCopiar: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  textoBotonCopiar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  cajaCiphertext: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 12,
  },
  textoCiphertext: {
    fontFamily: 'Courier',
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
  },
  ayudaFinal: {
    fontSize: 13,
    color: '#475569',
    marginTop: 2,
  },
  botonNuevo: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginTop: 4,
  },
  textoBotonNuevo: {
    color: '#1D4ED8',
    fontWeight: '600',
    fontSize: 14,
  },
});
