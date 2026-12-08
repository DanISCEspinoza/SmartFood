import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { usePedidosOfflineViewModel } from '../src/viewmodels/usePedidosOfflineViewModel';

export default function PedidosPendientes() {
  const {
    items, total, carritoListo, sinConexion, comprobando, pendientes,
    sincronizados, verificados, revisandoEstados, avisoEstados,
    cargando, ocupado, mensaje, guardar, sincronizar, descartar, actualizarEstados
  } = usePedidosOfflineViewModel();

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido}>
      <Pressable onPress={() => router.back()}><Text style={styles.volver}>‹ Volver</Text></Pressable>
      <Text style={styles.titulo}>Pedidos guardados</Text>
      <Text style={styles.subtitulo}>
        Puedes preparar pedidos sin conexión. Solo serán recibidos en cafetería al sincronizarse con Express.
      </Text>

      <View style={[styles.aviso, sinConexion ? styles.avisoOffline : styles.avisoOnline]}>
        <Text style={styles.avisoTexto}>
          {comprobando ? 'Comprobando conexión...' : sinConexion
            ? 'Sin conexión: se conservan los pedidos localmente.'
            : 'Red disponible. Puedes intentar sincronizar con el servidor.'}
        </Text>
      </View>

      <View style={styles.tarjeta}>
        <Text style={styles.seccion}>Carrito actual</Text>
        <Text style={styles.texto}>{items.length} productos diferentes · Total estimado: ${total.toFixed(2)}</Text>
        <Pressable disabled={ocupado || !carritoListo || items.length === 0}
          onPress={() => { void guardar(); }}
          style={[styles.boton, styles.botonGuardar, (ocupado || !carritoListo || !items.length) && styles.desactivado]}>
          <Text style={styles.textoBoton}>Guardar pedido sin enviar</Text>
        </Pressable>
        <Text style={styles.nota}>Guardar no confirma el pedido ni cobra dinero.</Text>
      </View>

      <View style={styles.filaCabecera}>
        <Text style={styles.seccion}>Pendientes ({pendientes.length})</Text>
        <Pressable disabled={ocupado || pendientes.length === 0} onPress={() => { void sincronizar(); }}
          style={[styles.boton, styles.botonSync, (ocupado || !pendientes.length) && styles.desactivado]}>
          <Text style={styles.textoBoton}>Sincronizar ahora</Text>
        </Pressable>
      </View>

      {ocupado && <ActivityIndicator size="large" color="#126442" />}
      {!!mensaje && <Text style={styles.mensaje}>{mensaje}</Text>}
      {cargando && <ActivityIndicator size="large" />}
      {!cargando && pendientes.length === 0 && <Text style={styles.texto}>Sin pedidos pendientes.</Text>}

      {pendientes.map(p => (
        <View style={styles.tarjeta} key={p.clave}>
          <Text style={styles.identificador}>Pedido local · {new Date(p.creadoEn).toLocaleString()}</Text>
          <Text style={styles.estado}>{p.requiereRevision ? 'Requiere revisión' : 'Pendiente de sincronizar'}</Text>
          {p.productos.map(prod => (
            <Text style={styles.texto} key={prod.idProducto}>
              {prod.cantidad} × {prod.nombre}
            </Text>
          ))}
          <Text style={styles.importe}>Estimado: ${p.totalEstimado.toFixed(2)}</Text>
          {!!p.observacion && <Text style={styles.advertencia}>{p.observacion}</Text>}
          <Text style={styles.nota}>Sin folio: cafetería aún no lo ha confirmado. Precios sujetos a validación.</Text>
          <Pressable onPress={() => descartar(p.clave)} style={styles.botonDescartar}>
            <Text style={styles.textoDescartar}>Descartar pedido local</Text>
          </Pressable>
        </View>
      ))}

      <Text style={styles.seccion}>Sincronizados ({sincronizados.length})</Text>
      {sincronizados.length > 0 && (
        <Pressable disabled={revisandoEstados || ocupado}
          onPress={() => { void actualizarEstados(); }}
          style={[styles.boton, styles.botonSync, (revisandoEstados || ocupado) && styles.desactivado]}>
          <Text style={styles.textoBoton}>{revisandoEstados ? 'Consultando estados...' : 'Actualizar estados'}</Text>
        </Pressable>
      )}
      {!!avisoEstados && <Text style={styles.advertencia}>{avisoEstados}</Text>}
      {!sincronizados.length && <Text style={styles.texto}>Todavía no has sincronizado ningún pedido offline.</Text>}
      {sincronizados.map(({ clave, pedido }) => {
        const verificado = verificados.includes(Number(pedido.idPedido));
        return (
          <View style={styles.tarjeta} key={clave}>
            <Text style={styles.identificador}>{pedido.folio}</Text>
            <Text style={styles.texto}>
              {verificado ? 'Estado actual: ' : 'Último estado guardado: '}{pedido.estado}
            </Text>
            <Text style={styles.importe}>Total confirmado: ${Number(pedido.total).toFixed(2)}</Text>
            {pedido.estado === 'pendiente_pago' && verificado && (
              <Pressable style={[styles.boton, styles.botonSync]} onPress={() => router.push({
                pathname: '/pago',
                params: {
                  idPedido: String(pedido.idPedido), folio: pedido.folio,
                  total: Number(pedido.total).toFixed(2)
                }
              })}>
                <Text style={styles.textoBoton}>Ir al pago (en línea)</Text>
              </Pressable>
            )}
            {pedido.estado === 'pendiente_pago' && !verificado && (
              <Text style={styles.nota}>Verifica el estado con el servidor antes de intentar pagar.</Text>
            )}
            {pedido.estado !== 'pendiente_pago' && (
              <Text style={styles.estadoExitoso}>Ya no requiere pago desde esta pantalla.</Text>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#F7FAF8' },
  contenido: { padding: 22, paddingTop: 54, paddingBottom: 70, gap: 14 },
  volver: { fontSize: 17, color: '#174B39', fontWeight: '600' },
  titulo: { fontSize: 28, fontWeight: 'bold', color: '#173D2B' },
  subtitulo: { fontSize: 15, lineHeight: 22, color: '#53605A' },
  aviso: { padding: 14, borderRadius: 12 },
  avisoOffline: { backgroundColor: '#FFF2D5' },
  avisoOnline: { backgroundColor: '#E1F4E7' },
  avisoTexto: { fontSize: 14, color: '#1B3F2B' },
  tarjeta: { backgroundColor: 'white', borderRadius: 14, padding: 16, gap: 8, elevation: 1 },
  seccion: { fontSize: 19, fontWeight: 'bold', color: '#173D2B' },
  texto: { fontSize: 15, color: '#38423C' },
  nota: { fontSize: 12, color: '#69736C' },
  mensaje: { color: '#224C34', fontSize: 14, paddingVertical: 6 },
  filaCabecera: { gap: 8 },
  boton: { borderRadius: 10, alignItems: 'center', paddingVertical: 13, paddingHorizontal: 12 },
  botonGuardar: { backgroundColor: '#137342' },
  botonSync: { backgroundColor: '#2459A8', marginTop: 8 },
  textoBoton: { color: 'white', fontWeight: 'bold', fontSize: 15 },
  desactivado: { opacity: 0.42 },
  estado: { fontSize: 14, fontWeight: '700', color: '#9A5A0C' },
  estadoExitoso: { fontSize: 13, color: '#126442', fontWeight: '600' },
  identificador: { fontSize: 16, fontWeight: 'bold', color: '#173D2B' },
  importe: { fontWeight: '700', fontSize: 16 },
  advertencia: { color: '#A04518', fontSize: 13 },
  botonDescartar: { paddingVertical: 6, alignSelf: 'flex-start' },
  textoDescartar: { color: '#A12A2A', fontWeight: 'bold' }
});
