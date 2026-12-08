import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { router } from 'expo-router';
import { useMisPedidosViewModel } from '../src/viewmodels/useMisPedidosViewModel';
import type { EstadoPedidoHU11, MiPedido } from '../src/services/MisPedidosService';

const nombresEstado: Record<EstadoPedidoHU11, string> = {
  pendiente_pago: 'Pendiente de pago',
  recibido: 'Recibido por cafetería',
  en_preparacion: 'En preparación',
  listo: 'Listo para recoger',
  entregado: 'Entregado',
  cancelado: 'Cancelado'
};

const coloresEstado: Record<EstadoPedidoHU11, string> = {
  pendiente_pago: '#9A6700',
  recibido: '#1D4ED8',
  en_preparacion: '#92400E',
  listo: '#008F5A',
  entregado: '#475569',
  cancelado: '#B00020'
};

export default function MisPedidosScreen() {
  const { pedidos, cargando, error, origen, fechaConsulta, actualizar } = useMisPedidosViewModel();

  const mostrarPedido = ({ item }: { item: MiPedido }) => (
    <View style={styles.tarjeta}>
      <View style={styles.filaEncabezado}>
        <Text style={styles.folio}>{item.folio}</Text>
        <Text style={[styles.estado, { color: coloresEstado[item.estado] ?? '#475569' }]}>
          {nombresEstado[item.estado] ?? item.estado}
        </Text>
      </View>

      <Text style={styles.secundario}>Fecha del pedido: {item.fechaPedido}</Text>
      {item.fechaEntregada ? (
        <Text style={styles.secundario}>Entregado: {item.fechaEntregada}</Text>
      ) : null}

      <Text style={styles.subtitulo}>Productos</Text>
      {item.detalles.map((d, indice) => (
        <View key={`${item.idPedido}-${d.idProducto}-${indice}`} style={styles.filaProducto}>
          <Text style={styles.producto}>{d.cantidad} × {d.nombre}</Text>
          <Text style={styles.precio}>${d.subtotal.toFixed(2)}</Text>
        </View>
      ))}
      <Text style={styles.total}>Total: ${item.total.toFixed(2)}</Text>
      {item.estado === 'listo' ? (
        <Text style={styles.aviso}>¡Tu pedido ya está listo! Pasa a recogerlo.</Text>
      ) : null}
    </View>
  );

  return (
    <View style={styles.contenedor}>
      <Text style={styles.titulo}>Mis pedidos</Text>
      <Text style={styles.descripcion}>Consulta tu folio y el estado de tus últimos 30 pedidos.</Text>
      <View style={styles.acciones}>
        <Pressable style={styles.botonVolver} onPress={() => router.replace('/home')}>
          <Text style={styles.textoVolver}>Inicio</Text>
        </Pressable>
        <Pressable style={[styles.botonActualizar, cargando && styles.opaco]} onPress={() => void actualizar()} disabled={cargando}>
          <Text style={styles.textoActualizar}>{cargando ? 'Consultando...' : 'Actualizar'}</Text>
        </Pressable>
      </View>
      {origen === 'cache' ? (
        <View style={styles.avisoCache}>
          <Text style={styles.avisoCacheTitulo}>Sin conexión con el servidor: datos guardados</Text>
          <Text style={styles.avisoCacheTexto}>
            Los estados pueden estar desactualizados. Última consulta: {' '}
            {fechaConsulta ? new Date(fechaConsulta).toLocaleString() : 'desconocida'}
          </Text>
          <Text style={styles.avisoCacheTexto}>No puedes confirmar pedidos ni pagos sin conexión.</Text>
        </View>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {cargando ? <ActivityIndicator color="#008F5A" /> : null}
      <FlatList
        data={pedidos}
        keyExtractor={p => String(p.idPedido)}
        renderItem={mostrarPedido}
        refreshing={cargando}
        onRefresh={() => void actualizar()}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={!cargando && !error
          ? <Text style={styles.vacio}>Todavía no tienes pedidos registrados.</Text>
          : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: '#F5F7F5', paddingHorizontal: 20, paddingTop: 50 },
  titulo: { fontSize: 27, fontWeight: 'bold', color: '#173D2B' },
  descripcion: { marginTop: 6, marginBottom: 16, color: '#666666' },
  acciones: { flexDirection: 'row', gap: 10, marginBottom: 15 },
  botonVolver: { paddingVertical: 11, paddingHorizontal: 18, borderWidth: 1, borderColor: '#008F5A', borderRadius: 10 },
  textoVolver: { color: '#008F5A', fontWeight: 'bold' },
  botonActualizar: { backgroundColor: '#008F5A', paddingVertical: 11, paddingHorizontal: 18, borderRadius: 10 },
  textoActualizar: { color: 'white', fontWeight: 'bold' },
  opaco: { opacity: 0.5 },
  lista: { paddingBottom: 35, flexGrow: 1 },
  tarjeta: { padding: 16, borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE7DD', marginBottom: 14 },
  filaEncabezado: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  folio: { fontWeight: 'bold', fontSize: 19, color: '#008F5A' },
  estado: { fontSize: 14, fontWeight: 'bold' },
  secundario: { fontSize: 13, color: '#666666', marginBottom: 5 },
  subtitulo: { fontSize: 15, fontWeight: 'bold', marginTop: 8, marginBottom: 5, color: '#173D2B' },
  filaProducto: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  producto: { flex: 1, fontSize: 14, color: '#222222' },
  precio: { fontSize: 14, color: '#222222' },
  total: { fontWeight: 'bold', fontSize: 17, color: '#173D2B', textAlign: 'right', marginTop: 10 },
  aviso: { fontWeight: 'bold', color: '#008F5A', marginTop: 12 },
  error: { color: '#B00020', marginBottom: 10 },
  avisoCache: { backgroundColor: '#FFF2D8', borderColor: '#C58A1C', borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 12 },
  avisoCacheTitulo: { fontWeight: 'bold', color: '#754600', marginBottom: 4 },
  avisoCacheTexto: { color: '#754600', fontSize: 12, marginBottom: 3 },
  vacio: { textAlign: 'center', marginTop: 35, color: '#666666' }
});
