import { useRef, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';

import { useCarrito } from '../context/CarritoContext';
import { registrarPedidoApi } from '../services/PedidoService';

export function usePedidoViewModel() {

  const { items, vaciarCarrito } = useCarrito();

  const [confirmando, setConfirmando] = useState(false);

  // Evita peticiones simultáneas desde este botón
  const enProceso = useRef(false);

  const confirmarPedido = async () => {

    if (enProceso.current) return;

    // Comprobamos que existan productos
    if (items.length === 0) {

      Alert.alert(
        'Carrito vacío',
        'Agrega al menos un producto.'
      );

      return;
    }

    enProceso.current = true;
    setConfirmando(true);

    try {

      // Solicitamos registrar el pedido en MySQL
      const pedido = await registrarPedidoApi(items);

      // Vaciamos el carrito solamente si el
      // servidor confirmó el registro
      vaciarCarrito();

      // Mostramos el comprobante
      router.replace({
        pathname: '/pedidoConfirmado',
        params: {
          folio: pedido.folio,
          total: pedido.total.toFixed(2),
          estado: pedido.estado
        }
      });

    } catch (error) {

      console.error('Error al registrar pedido:', error);

      const mensaje = error instanceof Error
        ? error.message
        : 'No fue posible registrar el pedido.';

      Alert.alert(
        'Error al confirmar pedido',
        mensaje
      );

    } finally {

      enProceso.current = false;
      setConfirmando(false);
    }
  };

  return {
    confirmando,
    confirmarPedido
  };
}