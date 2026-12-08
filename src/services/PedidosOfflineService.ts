import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

import type { CarritoItem } from '../models/CarritoItem';
import type { PedidoRegistrado } from '../models/Pedido';
import { obtenerTokenSesion } from './SessionService';
import { obtenerIdLocalDelToken, obtenerIdUsuarioLocal } from './UsuarioLocalService';

const API_URL = 'http://192.168.1.204:3000';
const MAX_PENDIENTES = 8;
const trabajos = new Map<number, Promise<ResultadoSincronizacion>>();

export interface ProductoOffline {
  idProducto: number;
  nombre: string;
  cantidad: number;
  precioEstimado: number;
}

export interface PedidoOffline {
  clave: string;
  cuerpo: string;
  creadoEn: string;
  productos: ProductoOffline[];
  totalEstimado: number;
  observacion?: string;
  requiereRevision?: boolean;
}

export interface PedidoSincronizado {
  clave: string;
  sincronizadoEn: string;
  pedido: PedidoRegistrado;
}

export interface ResultadoSincronizacion {
  enviados: number;
  pendientes: number;
  mensaje: string;
}

function claveCola(id: number) { return `@smartfood:offline:cola:v1:${id}`; }
function claveHistorial(id: number) { return `@smartfood:offline:registrados:v1:${id}`; }
function claveLegada(id: number) { return `smartfood:pedido-pendiente:${id}`; }

async function leerCola(id: number): Promise<PedidoOffline[]> {
  const texto = await AsyncStorage.getItem(claveCola(id));
  if (!texto) return [];
  const valores: unknown = JSON.parse(texto);
  if (!Array.isArray(valores)) throw new Error('La cola local de pedidos tiene datos inválidos.');
  return valores as PedidoOffline[];
}

async function escribirCola(id: number, pedidos: PedidoOffline[]): Promise<void> {
  await AsyncStorage.setItem(claveCola(id), JSON.stringify(pedidos));
}

async function leerHistorial(id: number): Promise<PedidoSincronizado[]> {
  const texto = await AsyncStorage.getItem(claveHistorial(id));
  if (!texto) return [];
  const datos: unknown = JSON.parse(texto);
  return Array.isArray(datos) ? datos as PedidoSincronizado[] : [];
}

export async function leerPedidosOffline(): Promise<{
  pendientes: PedidoOffline[];
  sincronizados: PedidoSincronizado[];
}> {
  const id = await obtenerIdUsuarioLocal();
  return {
    pendientes: await leerCola(id),
    sincronizados: await leerHistorial(id)
  };
}

function construirCuerpo(items: CarritoItem[]): string {
  const productos = items.map(item => ({
    idProducto: item.producto.idProducto,
    cantidad: item.cantidad,
  })).sort((a, b) => a.idProducto - b.idProducto);
  if (!productos.length || productos.some(p =>
    !Number.isSafeInteger(p.idProducto) || p.idProducto <= 0 ||
    !Number.isSafeInteger(p.cantidad) || p.cantidad <= 0
  )) throw new Error('El carrito contiene productos o cantidades inválidas.');
  if (new Set(productos.map(p => p.idProducto)).size !== productos.length) {
    throw new Error('Hay productos repetidos en el carrito.');
  }
  return JSON.stringify({ productos });
}

/**
 * Solo guarda la intención de compra EN EL TELÉFONO; no confirma la compra
 * ni genera folio ni cobra nada. Puede funcionar sin conexión con /me.
 */
export async function guardarPedidoOffline(items: CarritoItem[]): Promise<PedidoOffline> {
  const id = await obtenerIdUsuarioLocal();
  const cuerpo = construirCuerpo(items);
  const cola = await leerCola(id);
  const mismo = cola.find(p => p.cuerpo === cuerpo);
  if (mismo) return mismo; // No crear dos intentos por doble toque.
  if (cola.length >= MAX_PENDIENTES) {
    throw new Error('Ya hay demasiados pedidos pendientes. Sincroniza antes de guardar más.');
  }

  // Compatibilidad con HU8: si un POST anterior perdió su respuesta,
  // reutilizar EXACTAMENTE su Idempotency-Key al guardar ese mismo carrito.
  let clave = `smartfood-${Crypto.randomUUID()}`;
  const anterior = await AsyncStorage.getItem(claveLegada(id));
  if (anterior) {
    let legado: { clave?: string; cuerpo?: string };
    try { legado = JSON.parse(anterior); }
    catch { throw new Error('Hay una solicitud anterior que necesita revisión.'); }
    if (legado.cuerpo !== cuerpo) {
      throw new Error(
        'Hay un pedido anterior cuyo resultado aún no conocemos. ' +
        'Reintenta o compruébalo antes de crear otro diferente.'
      );
    }
    if (typeof legado.clave === 'string') clave = legado.clave;
  }

  const nuevo: PedidoOffline = {
    clave,
    cuerpo,
    creadoEn: new Date().toISOString(),
    productos: items.map(item => ({
      idProducto: item.producto.idProducto,
      nombre: String(item.producto.nombre ?? `Producto #${item.producto.idProducto}`),
      cantidad: item.cantidad,
      precioEstimado: Number(item.producto.precio)
    })),
    totalEstimado: items.reduce((s, item) => s + Number(item.producto.precio) * item.cantidad, 0)
  };
  await escribirCola(id, [...cola, nuevo]);
  return nuevo;
}

/** Para evitar confirmar por segunda vía un pedido YA guardado en la cola. */
export async function existePedidoGuardadoOffline(items: CarritoItem[]): Promise<boolean> {
  const id = await obtenerIdUsuarioLocal();
  const cuerpo = construirCuerpo(items);
  return (await leerCola(id)).some(p => p.cuerpo === cuerpo);
}

export async function descartarPedidoOffline(clave: string): Promise<void> {
  const id = await obtenerIdUsuarioLocal();
  const cola = await leerCola(id);
  await escribirCola(id, cola.filter(p => p.clave !== clave));
  // No borrar el intento legado HU8: podría haber sido enviado realmente.
}

async function ejecutarSincronizacion(id: number, token: string): Promise<ResultadoSincronizacion> {
  const lista = await leerCola(id);
  if (!lista.length) return { enviados: 0, pendientes: 0, mensaje: 'No hay pedidos por sincronizar.' };
  let enviados = 0;
  let mensaje = '';

  for (const pendiente of lista) {
    if (pendiente.requiereRevision) continue;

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
      mensaje = 'No se pudo conectar con Express. Los pedidos siguen guardados.';
      break;
    } finally {
      clearTimeout(temporizador);
    }

    const datos: { mensaje?: string; pedido?: PedidoRegistrado } =
      await respuesta.json().catch(() => ({}));

    if (respuesta.ok && datos.pedido) {
      // Guardar comprobante local antes de quitar de la cola. Si algo falla,
      // un reintento usa la misma clave y Express no duplica el pedido.
      const registro: PedidoSincronizado = {
        clave: pendiente.clave,
        sincronizadoEn: new Date().toISOString(),
        pedido: datos.pedido
      };
      const historico = await leerHistorial(id);
      const nuevos = [registro, ...historico.filter(p => p.clave !== pendiente.clave)].slice(0, 30);
      await AsyncStorage.setItem(claveHistorial(id), JSON.stringify(nuevos));
      await escribirCola(id, (await leerCola(id)).filter(p => p.clave !== pendiente.clave));
      // Si esta clave venía del flujo previo, la operación ya fue confirmada.
      const textoLegado = await AsyncStorage.getItem(claveLegada(id));
      if (textoLegado) {
        try {
          if ((JSON.parse(textoLegado) as { clave?: string }).clave === pendiente.clave) {
            await AsyncStorage.removeItem(claveLegada(id));
          }
        } catch { /* No impedir una sincronización válida. */ }
      }
      enviados += 1;
      continue;
    }

    if (respuesta.status === 401) {
      mensaje = 'La sesión expiró. Inicia sesión para sincronizar.';
      break;
    }

    if (respuesta.status === 400 || respuesta.status === 422) {
      // Error definitivo: no insistir automáticamente; conservar para revisión.
      const cola = await leerCola(id);
      await escribirCola(id, cola.map(p => p.clave === pendiente.clave
        ? { ...p, requiereRevision: true, observacion: datos.mensaje || 'Revisar productos y disponibilidad.' }
        : p));
      mensaje = 'Algunos productos necesitan revisión. No se cobraron.';
      continue;
    }

    mensaje = datos.mensaje || `No se pudo enviar el pedido (HTTP ${respuesta.status}).`;
    break;
  }

  const restantes = await leerCola(id);
  return {
    enviados,
    pendientes: restantes.length,
    mensaje: mensaje || (enviados ? 'Pedidos registrados. Ya puedes proceder al pago en línea.' :
      'Sin nuevos envíos; revisa tus pedidos pendientes.')
  };
}

/** Protege contra pulsaciones/reconexiones simultáneas dentro de la app. */
export async function sincronizarPedidosOffline(): Promise<ResultadoSincronizacion> {
  const token = await obtenerTokenSesion();
  if (!token) throw new Error('Inicia sesión para sincronizar.');
  const id = obtenerIdLocalDelToken(token);
  const existente = trabajos.get(id);
  if (existente) return existente;
  const trabajo = ejecutarSincronizacion(id, token);
  trabajos.set(id, trabajo);
  try { return await trabajo; }
  finally { trabajos.delete(id); }
}

/**
 * HU12 — Corrección del historial sincronizado.
 * El comprobante que guardamos al sincronizar conserva el estado inicial.
 * Para saber si ya se pagó, consultamos el estado REAL del usuario autenticado
 * a través de HU11 (GET /mis-pedidos), sin volver a enviar ni pagar el pedido.
 *
 * No utilizamos la caché de HU11 para decidir si mostrar el botón de pago:
 * sin respuesta actual del servidor, ese botón permanece oculto.
 */
export async function refrescarEstadosPedidosSincronizados(): Promise<{
  sincronizados: PedidoSincronizado[];
  verificados: number[];
}> {
  const id = await obtenerIdUsuarioLocal();
  const historial = await leerHistorial(id);
  if (!historial.length) return { sincronizados: [], verificados: [] };

  const token = await obtenerTokenSesion();
  if (!token) throw new Error('Inicia sesión para consultar el estado actual.');

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), 8000);
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/mis-pedidos`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      signal: controlador.signal
    });
  } catch {
    throw new Error('No se pudo actualizar el estado. Se muestra el último dato guardado.');
  } finally {
    clearTimeout(temporizador);
  }

  const datos: { mensaje?: string; pedidos?: PedidoRegistrado[] } =
    await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (respuesta.status === 401) {
      throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
    }
    throw new Error(datos.mensaje || `No se pudo actualizar el estado (HTTP ${respuesta.status}).`);
  }
  if (!Array.isArray(datos.pedidos)) {
    throw new Error('El servidor devolvió una lista de pedidos inválida.');
  }

  // HU11 devuelve exclusivamente pedidos propios (verificados con el JWT).
  const actuales = new Map<number, PedidoRegistrado>(
    datos.pedidos.map(p => [Number(p.idPedido), p])
  );
  const nuevos = historial.map(registro => {
    const remoto = actuales.get(Number(registro.pedido.idPedido));
    return remoto ? {
      ...registro,
      pedido: { ...registro.pedido, ...remoto }
    } : registro;
  });

  // Persistimos el nuevo estado para que también sea visible sin conexión.
  await AsyncStorage.setItem(claveHistorial(id), JSON.stringify(nuevos));
  return {
    sincronizados: nuevos,
    verificados: [...actuales.keys()]
  };
}
