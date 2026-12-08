import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  consultarColaPedidos,
  type PedidoCola
} from '../services/ColaPedidosService';
import { cambiarEstadoPedidoApi, type EstadoDestino } from '../services/EstadoPedidoService';

const siguienteEstado: Record<PedidoCola['estado'], EstadoDestino> = {
  recibido: 'en_preparacion',
  en_preparacion: 'listo',
  listo: 'entregado'
};

export function useColaPedidosViewModel() {
  const [pedidos, setPedidos] = useState<PedidoCola[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [procesandoId, setProcesandoId] = useState<number | null>(null);
  const cambioEnProceso = useRef(false);

  const cargarPedidos = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setPedidos(await consultarColaPedidos());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar pedidos.');
      setPedidos([]);
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void cargarPedidos();
  }, [cargarPedidos]));

  const avanzarPedido = useCallback(async (pedido: PedidoCola) => {
    if (cambioEnProceso.current) return;
    cambioEnProceso.current = true;
    setProcesandoId(pedido.idPedido);
    setError(null);
    try {
      await cambiarEstadoPedidoApi(pedido.idPedido, siguienteEstado[pedido.estado]);
      await cargarPedidos();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo actualizar el estado.');
      // Si la respuesta se perdió, recuperamos el estado real del servidor.
      try { setPedidos(await consultarColaPedidos()); } catch { /* Conservamos mensaje original */ }
    } finally {
      cambioEnProceso.current = false;
      setProcesandoId(null);
    }
  }, [cargarPedidos]);

  return { pedidos, cargando, error, cargarPedidos, procesandoId, avanzarPedido };
}
