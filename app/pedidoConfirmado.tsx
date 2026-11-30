import {
  View,
  Text,
  Pressable,
  StyleSheet
} from 'react-native';

import {
  router,
  useLocalSearchParams
} from 'expo-router';

export default function PedidoConfirmadoScreen() {

  const { folio, total, estado } =
    useLocalSearchParams<{
      folio?: string;
      total?: string;
      estado?: string;
    }>();

  // Evitamos mostrar un comprobante vacío
  if (!folio) {
    return (
      <View style={styles.contenedor}>
        <Text style={styles.titulo}>
          No se encontró el comprobante.
        </Text>

        <Pressable
          style={styles.boton}
          onPress={() => router.replace('/home')}
        >
          <Text style={styles.textoBoton}>
            Volver al inicio
          </Text>
        </Pressable>
      </View>
    );
  }

  const totalNumero = Number(total);

  return (
    <View style={styles.contenedor}>

      <View style={styles.tarjeta}>

        <Text style={styles.icono}>✓</Text>

        <Text style={styles.titulo}>
          ¡Pedido registrado!
        </Text>

        <Text style={styles.descripcion}>
          Tu pedido se registró correctamente
          en SmartFood.
        </Text>

        <Text style={styles.etiqueta}>
          Folio de pedido
        </Text>

        <Text style={styles.folio}>
          {folio}
        </Text>

        <Text style={styles.etiqueta}>
          Total
        </Text>

        <Text style={styles.total}>
          {Number.isFinite(totalNumero)
            ? `$${totalNumero.toFixed(2)}`
            : 'No disponible'}
        </Text>

        <Text style={styles.estado}>
          Estado: {estado === 'pendiente_pago'
            ? 'Pendiente de pago'
            : estado || 'No disponible'}
        </Text>

        <Text style={styles.aviso}>
          Tu pedido está registrado,
          pero todavía no se ha realizado
          el pago ni enviado a preparación.
        </Text>

      </View>

      <Pressable
        style={styles.boton}
        onPress={() => router.replace('/home')}
      >
        <Text style={styles.textoBoton}>
          Volver al inicio
        </Text>
      </Pressable>

    </View>
  );
}

const styles = StyleSheet.create({

  contenedor: {
    flex: 1,
    backgroundColor: '#F5F7F5',
    justifyContent: 'center',
    padding: 24
  },

  tarjeta: {
    backgroundColor: '#FFFFFF',
    padding: 28,
    borderRadius: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8E2'
  },

  icono: {
    fontSize: 50,
    color: '#008F5A',
    fontWeight: 'bold',
    marginBottom: 12
  },

  titulo: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#173D2B',
    textAlign: 'center'
  },

  descripcion: {
    fontSize: 15,
    color: '#666666',
    textAlign: 'center',
    marginTop: 12
  },

  etiqueta: {
    fontSize: 14,
    color: '#666666',
    marginTop: 25
  },

  folio: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#008F5A',
    marginTop: 5
  },

  total: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#222222',
    marginTop: 6
  },

  estado: {
    fontSize: 15,
    color: '#A66A00',
    marginTop: 20,
    fontWeight: 'bold'
  },

  aviso: {
    fontSize: 13,
    color: '#777777',
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 20
  },

  boton: {
    backgroundColor: '#008F5A',
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
    alignItems: 'center'
  },

  textoBoton: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold'
  }
});