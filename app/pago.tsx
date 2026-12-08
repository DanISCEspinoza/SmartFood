import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  pagarPedidoDemo,
  type MetodoPagoDemo,
  type ResultadoTarjetaDemo
} from '../src/services/PagoService';

export default function PagoScreen() {
  const params = useLocalSearchParams<{
    idPedido?: string;
    folio?: string;
    total?: string;
  }>();
  const idPedido = Number(params.idPedido);
  const total = Number(params.total);
  const valido = Number.isSafeInteger(idPedido) && idPedido > 0 &&
    !!params.folio && Number.isFinite(total) && total > 0;

  const [metodo, setMetodo] = useState<MetodoPagoDemo>('tarjeta');
  const [resultadoDemo, setResultadoDemo] = useState<ResultadoTarjetaDemo>('aprobado');
  const [procesando, setProcesando] = useState(false);
  const enProceso = useRef(false);

  const confirmarPago = async () => {
    if (enProceso.current || !valido) return;
    enProceso.current = true;
    setProcesando(true);
    try {
      const resultado = await pagarPedidoDemo(
        idPedido,
        metodo,
        metodo === 'tarjeta' ? resultadoDemo : undefined
      );

      if (resultado.pago.estadoPago === 'confirmado') {
        router.replace({
          pathname: '/pedidoConfirmado',
          params: {
            folio: params.folio!,
            total: total.toFixed(2),
            estado: resultado.estadoPedido
          }
        });
        return;
      }

      Alert.alert(
        'Pago rechazado',
        'El pedido sigue pendiente de pago. Puedes realizar otro intento de demostración.'
      );
    } catch (error) {
      Alert.alert(
        'No se completó el pago',
        error instanceof Error ? error.message : 'Ocurrió un error inesperado.'
      );
    } finally {
      enProceso.current = false;
      setProcesando(false);
    }
  };

  if (!valido) {
    return (
      <View style={styles.centro}>
        <Text style={styles.titulo}>No se encontraron los datos del pedido.</Text>
        <Text style={styles.ayuda}>Regresa al inicio y revisa el pedido antes de pagar.</Text>
        <Pressable style={styles.boton} onPress={() => router.replace('/home')}>
          <Text style={styles.botonTexto}>Ir al inicio</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <Text style={styles.titulo}>Pago del pedido</Text>
      <Text style={styles.aviso}>Modo de demostración: no se realizan cargos bancarios reales.</Text>
      <View style={styles.tarjeta}>
        <Text style={styles.etiqueta}>Folio</Text>
        <Text style={styles.folio}>{params.folio}</Text>
        <Text style={styles.etiqueta}>Total a pagar</Text>
        <Text style={styles.total}>${total.toFixed(2)}</Text>
      </View>

      <Text style={styles.subtitulo}>Método de pago</Text>
      <View style={styles.fila}>
        <Pressable
          disabled={procesando}
          style={[styles.opcion, metodo === 'tarjeta' && styles.seleccionado]}
          onPress={() => setMetodo('tarjeta')}
        >
          <Text style={styles.opcionTexto}>Tarjeta demo</Text>
        </Pressable>
        <Pressable
          disabled={procesando}
          style={[styles.opcion, metodo === 'saldo' && styles.seleccionado]}
          onPress={() => setMetodo('saldo')}
        >
          <Text style={styles.opcionTexto}>Saldo</Text>
        </Pressable>
      </View>

      {metodo === 'tarjeta' ? (
        <>
          <Text style={styles.subtitulo}>Resultado de prueba</Text>
          <View style={styles.fila}>
            <Pressable
              disabled={procesando}
              style={[styles.opcion, resultadoDemo === 'aprobado' && styles.seleccionado]}
              onPress={() => setResultadoDemo('aprobado')}
            >
              <Text style={styles.opcionTexto}>Aprobar</Text>
            </Pressable>
            <Pressable
              disabled={procesando}
              style={[styles.opcion, resultadoDemo === 'rechazado' && styles.seleccionado]}
              onPress={() => setResultadoDemo('rechazado')}
            >
              <Text style={styles.opcionTexto}>Rechazar</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <Text style={styles.ayuda}>
          El saldo disponible se validará en el servidor. Si no alcanza, el intento será rechazado.
        </Text>
      )}

      <Pressable
        disabled={procesando}
        style={[styles.boton, procesando && styles.deshabilitado]}
        onPress={confirmarPago}
      >
        {procesando ? <ActivityIndicator color="#FFFFFF"/> : (
          <Text style={styles.botonTexto}>Confirmar pago de demostración</Text>
        )}
      </Pressable>
      <Text style={styles.ayuda}>
        Si falla Internet, reintenta con la misma selección para recuperar el resultado sin duplicar el pago.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexGrow: 1, backgroundColor: '#F5F7F5', padding: 24, paddingTop: 56 },
  centro: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#F5F7F5' },
  titulo: { fontSize: 26, fontWeight: 'bold', color: '#173D2B', marginBottom: 14 },
  subtitulo: { fontSize: 17, fontWeight: 'bold', color: '#173D2B', marginTop: 24, marginBottom: 10 },
  aviso: { fontSize: 14, color: '#775A00', marginBottom: 20 },
  tarjeta: { backgroundColor: 'white', borderRadius: 18, padding: 22, borderColor: '#E2E8E2', borderWidth: 1 },
  etiqueta: { color: '#666666', fontSize: 14, marginTop: 8 },
  folio: { color: '#008F5A', fontSize: 24, fontWeight: 'bold', marginTop: 6 },
  total: { color: '#222222', fontSize: 28, fontWeight: 'bold', marginTop: 6 },
  fila: { flexDirection: 'row', gap: 10 },
  opcion: { flex: 1, backgroundColor: '#FFFFFF', borderColor: '#CAD6CA', borderWidth: 1, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center' },
  seleccionado: { borderColor: '#008F5A', backgroundColor: '#E5F5ED', borderWidth: 2 },
  opcionTexto: { color: '#173D2B', fontWeight: '600', textAlign: 'center' },
  boton: { backgroundColor: '#008F5A', padding: 16, borderRadius: 12, marginTop: 28, alignItems: 'center' },
  botonTexto: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  deshabilitado: { opacity: 0.65 },
  ayuda: { color: '#777777', fontSize: 13, lineHeight: 20, marginTop: 18 }
});
