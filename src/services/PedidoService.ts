import type { CarritoItem } from '../models/CarritoItem';
import type { PedidoRegistrado } from '../models/Pedido';

import { obtenerTokenSesion } from './SessionService';
import { existePedidoGuardadoOffline } from './PedidosOfflineService';
import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://192.168.1.204:3000';

interface RespuestaPedido {
  mensaje?: string;
  pedido?: PedidoRegistrado;
}

interface PedidoPendiente {
  clave: string;
  cuerpo: string;
}

async function obtenerIdUsuario(token: string): Promise<number> {
  let respuesta: Response;
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), 8000);
  try {
    respuesta = await fetch(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controlador.signal
    });
  } catch {
    throw new Error('No se pudo comprobar tu sesión. Revisa tu conexión.');
  } finally {
    clearTimeout(temporizador);
  }
  if (!respuesta.ok) {
    throw new Error(respuesta.status === 401
      ? 'Tu sesión expiró. Inicia sesión nuevamente.'
      : 'No se pudo comprobar tu sesión.');
  }
  const datos = await respuesta.json();
  const idUsuario = datos.usuario?.idUsuario;
  if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0) {
    throw new Error('No se pudo identificar al usuario.');
  }
  return idUsuario;
}

export async function registrarPedidoApi(items: CarritoItem[]): Promise<PedidoRegistrado> {
  const token = await obtenerTokenSesion();
  if (!token) throw new Error('Tu sesión no está disponible. Inicia sesión nuevamente.');

  // HU12: nunca confirmar por una segunda vía una orden que ya está en cola.
  if (await existePedidoGuardadoOffline(items)) {
    throw new Error('Este pedido está guardado sin conexión. Abre "Pedidos guardados" para sincronizarlo con la misma clave.');
  }

  const idUsuario = await obtenerIdUsuario(token);
  const productos = items.map(item => ({
    idProducto: item.producto.idProducto,
    cantidad: item.cantidad
  })).sort((a, b) => a.idProducto - b.idProducto);
  const cuerpo = JSON.stringify({ productos });
  const storageKey = `smartfood:pedido-pendiente:${idUsuario}`;
  const guardado = await AsyncStorage.getItem(storageKey);
  let pendiente: PedidoPendiente;

  if (guardado) {
    try { pendiente = JSON.parse(guardado); }
    catch { throw new Error('Los datos del pedido pendiente no se pudieron leer.'); }
    if (!pendiente || typeof pendiente.clave !== 'string' || typeof pendiente.cuerpo !== 'string') {
      throw new Error('El pedido pendiente no es válido.');
    }
    if (pendiente.cuerpo !== cuerpo) {
      throw new Error('Hay un pedido anterior pendiente de confirmar. No modifiques sus productos hasta recuperar el resultado.');
    }
  } else {
    pendiente = { clave: `smartfood-${Crypto.randomUUID()}`, cuerpo };
    await AsyncStorage.setItem(storageKey, JSON.stringify(pendiente));
  }

  let respuesta: Response;
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), 12000);
  try {
    respuesta = await fetch(`${API_URL}/pedidos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'Idempotency-Key': pendiente.clave
      },
      body: pendiente.cuerpo,
      signal: controlador.signal
    });
  } catch {
    throw new Error(
      'No se pudo conectar con SmartFood. Conservamos tu solicitud para reintentar. ' +
      'No se ha confirmado todavía si el pedido fue registrado.'
    );
  } finally {
    clearTimeout(temporizador);
  }

  const datos: RespuestaPedido = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (respuesta.status === 400 || respuesta.status === 422) {
      await AsyncStorage.removeItem(storageKey);
    }
    if (respuesta.status === 401) {
      throw new Error('Tu sesión expiró. Inicia sesión nuevamente.');
    }
    throw new Error(datos.mensaje || 'No fue posible registrar el pedido.');
  }
  if (!datos.pedido) throw new Error('No se recibió la confirmación del pedido.');

  await AsyncStorage.removeItem(storageKey);
  return datos.pedido;
}
