import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

// [UI-02] Pantalla 1: Inicio con accesos directos a Lado A (Enviar) y Lado B (Recibir)
export default function InicioScreen() {
  const router = useRouter();

  return (
    <View style={styles.contenedor}>
      <View style={styles.encabezado}>
        <Text style={styles.insignia}>AES-256 · PBKDF2-SHA256</Text>
        <Text style={styles.titulo}>Buzón Secreto</Text>
        <Text style={styles.subtitulo}>
          Cifra y descifra mensajes con clave simétrica directamente en tu dispositivo.
        </Text>
      </View>

      <View style={styles.acciones}>
        <Pressable
          style={({ pressed }) => [styles.botonPrimario, pressed && styles.presionado]}
          onPress={() => router.push('/enviar')}
        >
          <Text style={styles.tituloBotonPrimario}>Enviar mensaje secreto</Text>
          <Text style={styles.subtituloBotonPrimario}>
            Lado A · Cifra tu mensaje y genera un código
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.botonSecundario, pressed && styles.presionado]}
          onPress={() => router.push('/recibir')}
        >
          <Text style={styles.tituloBotonSecundario}>Recibir mensaje</Text>
          <Text style={styles.subtituloBotonSecundario}>
            Lado B · Ingresa el código y la clave para descifrar
          </Text>
        </Pressable>
      </View>

      <View style={styles.notaSeguridad}>
        <Text style={styles.textoNota}>
          La clave secreta nunca se guarda ni sale de tu dispositivo.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 24,
    justifyContent: 'space-between',
  },
  encabezado: {
    marginTop: 28,
    gap: 10,
  },
  insignia: {
    alignSelf: 'flex-start',
    backgroundColor: '#DBEAFE',
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  titulo: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitulo: {
    fontSize: 16,
    color: '#475569',
    lineHeight: 23,
  },
  acciones: {
    gap: 16,
  },
  botonPrimario: {
    backgroundColor: '#1D4ED8',
    paddingVertical: 22,
    paddingHorizontal: 20,
    borderRadius: 16,
    gap: 6,
  },
  tituloBotonPrimario: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  subtituloBotonPrimario: {
    color: '#DBEAFE',
    fontSize: 14,
  },
  botonSecundario: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 22,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#1D4ED8',
    gap: 6,
  },
  tituloBotonSecundario: {
    color: '#1D4ED8',
    fontSize: 20,
    fontWeight: '700',
  },
  subtituloBotonSecundario: {
    color: '#475569',
    fontSize: 14,
  },
  presionado: {
    opacity: 0.82,
  },
  notaSeguridad: {
    backgroundColor: '#E2E8F0',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
  },
  textoNota: {
    color: '#334155',
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '500',
  },
});
