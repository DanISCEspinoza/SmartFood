import { obtenerTokenSesion } from './SessionService';
import type { PedidoCola } from './ColaPedidosService';

// Mantener la misma dirección usada en PedidoService.ts y ColaPedidosService.ts.
const API_URL = 'http://192.168.1.204:3000';

export type EstadoDestino = 'en_preparacion' | 'listo' | 'entregado';

interface RespuestaCambioEstado {
  mensaje?: string;
  pedido?: { idPedido: number; folio: string; estado: PedidoCola['estado'] | 'entregado' };
  cambioAplicado?: boolean;
}

export async function cambiarEstadoPedidoApi(
  idPedido: number,
  estadoNuevo: EstadoDestino
): Promise<RespuestaCambioEstado> {
  const token = await obtenerTokenSesion();
  if (!token) throw new Error('Tu sesión no está disponible. Inicia sesión nuevamente.');

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/pedidos/${idPedido}/estado`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ estadoNuevo })
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Actualiza la cola para comprobar el estado.');
  }

  const datos: RespuestaCambioEstado = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (respuesta.status === 401) throw new Error('La sesión expiró o la cuenta ya no está disponible.');
    if (respuesta.status === 403) throw new Error('No tienes permiso para actualizar pedidos.');
    if (respuesta.status === 409) throw new Error(datos.mensaje ?? 'El pedido cambió. Actualiza la cola.');
    throw new Error(datos.mensaje ?? 'No se pudo actualizar el pedido.');
  }
  if (!datos.pedido) throw new Error('El servidor no confirmó el estado del pedido. Actualiza la cola.');
  return datos;
}
