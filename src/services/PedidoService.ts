import type { CarritoItem } from '../models/CarritoItem';
import type { PedidoRegistrado } from '../models/Pedido';

import { obtenerTokenSesion } from './SessionService';

// Utiliza la misma IP de ApiAuthService.ts
const API_URL = 'http://192.168.1.204:3000';

interface RespuestaPedido {
  mensaje?: string;
  pedido?: PedidoRegistrado;
}

export async function registrarPedidoApi(
  items: CarritoItem[]
): Promise<PedidoRegistrado> {

  // Recuperamos el JWT guardado en SecureStore
  const token = await obtenerTokenSesion();

  if (!token) {
    throw new Error(
      'Tu sesión no está disponible. Inicia sesión nuevamente.'
    );
  }

  // Enviamos solamente identificadores y cantidades
  const productos = items.map(item => ({
    idProducto: item.producto.idProducto,
    cantidad: item.cantidad
  }));

  // Enviamos el pedido a Express
  const respuesta = await fetch(`${API_URL}/pedidos`, {
    method: 'POST',

    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },

    body: JSON.stringify({ productos })
  });

  // Leemos la respuesta del servidor
  const datos: RespuestaPedido =
    await respuesta.json().catch(() => ({}));

  // Comprobamos si ocurrió un error
  if (!respuesta.ok) {

    if (respuesta.status === 401) {
      throw new Error(
        'Tu sesión expiró o ya no es válida. Inicia sesión nuevamente.'
      );
    }

    throw new Error(
      datos.mensaje || 'No fue posible registrar el pedido.'
    );
  }

  if (!datos.pedido) {
    throw new Error(
      'No se recibió la confirmación del pedido.'
    );
  }

  return datos.pedido;
}