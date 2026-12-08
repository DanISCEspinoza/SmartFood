import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { obtenerTokenSesion } from './SessionService';

// Usar la misma IP local que ya funciona con Expo Go.
const API_URL = 'http://192.168.1.204:3000';
const PREFIJO_CACHE = 'smartfood_hu12_mis_pedidos_v1_';

export type EstadoPedidoHU11 =
  | 'pendiente_pago'
  | 'recibido'
  | 'en_preparacion'
  | 'listo'
  | 'entregado'
  | 'cancelado';

export interface DetalleMiPedido {
  idProducto: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface MiPedido {
  idPedido: number;
  folio: string;
  estado: EstadoPedidoHU11;
  total: number;
  fechaPedido: string;
  fechaEntregada: string | null;
  detalles: DetalleMiPedido[];
}

type RespuestaMisPedidos = {
  mensaje?: string;
  pedidos?: MiPedido[];
};

export type ResultadoPedidos = {
  pedidos: MiPedido[];
  origen: 'servidor' | 'cache';
  fechaConsulta: string;
};

type CachePedidos = {
  version: 1;
  fechaConsulta: string;
  pedidos: MiPedido[];
};

class ErrorHttp extends Error {
  constructor(readonly codigo: number, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorHttp';
  }
}

// La caché se separa por sesión. Nunca almacenamos el token ni su valor original.
async function obtenerClaveCache(token: string): Promise<string> {
  const huella = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    token
  );
  return `${PREFIJO_CACHE}${huella}`;
}

async function leerCacheDelToken(token: string): Promise<ResultadoPedidos | null> {
  try {
    const texto = await AsyncStorage.getItem(await obtenerClaveCache(token));
    if (!texto) return null;
    const datos = JSON.parse(texto) as Partial<CachePedidos>;
    if (datos.version !== 1 || !Array.isArray(datos.pedidos) || typeof datos.fechaConsulta !== 'string') {
      return null;
    }
    return {
      pedidos: datos.pedidos,
      origen: 'cache',
      fechaConsulta: datos.fechaConsulta
    };
  } catch {
    // Caché dañada o inaccesible: nunca debe impedir la consulta normal.
    return null;
  }
}

export async function leerMisPedidosCache(): Promise<ResultadoPedidos | null> {
  const token = await obtenerTokenSesion();
  if (!token) return null;
  return leerCacheDelToken(token);
}

export async function consultarMisPedidosConCache(): Promise<ResultadoPedidos> {
  const token = await obtenerTokenSesion();
  if (!token) {
    throw new Error('No hay una sesión activa. Vuelve a iniciar sesión.');
  }

  // Un tiempo límite evita que la pantalla quede esperando al perder la red.
  const controlador = new AbortController();
  const tiempoLimite = setTimeout(() => controlador.abort(), 7000);

  try {
    const respuesta = await fetch(`${API_URL}/mis-pedidos`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      signal: controlador.signal
    });

    const datos: RespuestaMisPedidos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
      if (respuesta.status === 401) {
        throw new ErrorHttp(401, 'Tu sesión expiró o tu cuenta está inactiva. Inicia sesión nuevamente.');
      }
      throw new ErrorHttp(respuesta.status, datos.mensaje ?? 'No fue posible consultar tus pedidos.');
    }
    if (!Array.isArray(datos.pedidos)) {
      throw new Error('La respuesta del servidor no tiene el formato esperado.');
    }

    const ahora = new Date().toISOString();
    const resultado: ResultadoPedidos = {
      pedidos: datos.pedidos,
      origen: 'servidor',
      fechaConsulta: ahora
    };

    // Una falla local del almacenamiento no debe arruinar una consulta exitosa.
    try {
      const cache: CachePedidos = {
        version: 1,
        fechaConsulta: ahora,
        pedidos: datos.pedidos
      };
      await AsyncStorage.setItem(await obtenerClaveCache(token), JSON.stringify(cache));
    } catch {
      // La pantalla sigue mostrando los datos que llegaron del servidor.
    }
    return resultado;
  } catch (error) {
    // Si el servidor rechaza la sesión o la solicitud, nunca ocultamos el error
    // devolviendo una copia local como si el usuario siguiera autorizado.
    if (error instanceof ErrorHttp && error.codigo < 500) {
      throw error;
    }
    // No convertir respuestas de formato erróneo en 'sin conexión'.
    if (error instanceof Error && error.message === 'La respuesta del servidor no tiene el formato esperado.') {
      throw error;
    }

    const cache = await leerCacheDelToken(token);
    if (cache) return cache;
    throw new Error('No hay conexión con SmartFood y todavía no hay pedidos guardados en este dispositivo.');
  } finally {
    clearTimeout(tiempoLimite);
  }
}

// Compatibilidad con código previo que solo esperaba la lista de pedidos.
export async function consultarMisPedidos(): Promise<MiPedido[]> {
  const resultado = await consultarMisPedidosConCache();
  return resultado.pedidos;
}
