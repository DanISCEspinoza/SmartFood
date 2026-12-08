import { useRef, useState } from 'react';
import { Alert } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { router } from 'expo-router';

import { useCarrito } from '../context/CarritoContext';
import { registrarPedidoApi } from '../services/PedidoService';
import { guardarPedidoOffline } from '../services/PedidosOfflineService';

export function usePedidoViewModel() {
  const { items, vaciarCarrito, carritoListo } = useCarrito();
  const [confirmando, setConfirmando] = useState(false);
  const enProceso = useRef(false);

  const confirmarPedido = async () => {
    if (enProceso.current) return;
    if (!carritoListo) {
      Alert.alert('Cargando carrito', 'Espera a que se recuperen tus productos guardados.');
      return;
    }
    if (items.length === 0) {
      Alert.alert('Carrito vacío', 'Agrega al menos un producto.');
      return;
    }
    enProceso.current = true;
    setConfirmando(true);
    const snapshot = items.map(item => ({ ...item, producto: { ...item.producto } }));

    const guardarLocal = async () => {
      try {
        await guardarPedidoOffline(snapshot);
        vaciarCarrito();
        Alert.alert('Pedido guardado', 'Todavía NO está registrado en cafetería ni pagado. Sincronízalo cuando vuelva la conexión.');
        router.replace('/pedidosPendientes');
      } catch (error) {
        Alert.alert('No se pudo guardar', error instanceof Error ? error.message : 'Error inesperado.');
      }
    };

    try {
      const red = await NetInfo.fetch();
      if (red.isConnected === false || red.isInternetReachable === false) {
        await guardarLocal();
        return;
      }

      const pedido = await registrarPedidoApi(snapshot);
      vaciarCarrito();
      router.replace({
        pathname: '/pago',
        params: {
          idPedido: String(pedido.idPedido),
          folio: pedido.folio,
          total: Number(pedido.total).toFixed(2)
        }
      });
    } catch (error) {
      const mensaje = error instanceof Error ? error.message : 'No fue posible registrar el pedido.';
      // Si hubo un intento de POST cuya respuesta se perdió, el servicio
      // offline REUTILIZA la misma clave legada: no genera una segunda orden.
      if (/conect|red|network|fetch|revisa tu conexión/i.test(mensaje)) {
        Alert.alert('Sin conexión con SmartFood',
          `${mensaje}\n\n¿Deseas conservar este carrito para sincronizarlo después?`,
          [
            { text: 'Conservar carrito', style: 'cancel' },
            { text: 'Guardar sin enviar', onPress: () => { void guardarLocal(); } }
          ]);
      } else {
        Alert.alert('Error al confirmar pedido', mensaje);
      }
    } finally {
      enProceso.current = false;
      setConfirmando(false);
    }
  };

  return { confirmando, confirmarPedido };
}
