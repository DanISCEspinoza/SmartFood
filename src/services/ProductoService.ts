import type { Producto } from '../models/Producto';
import {
  consultarCatalogoConCache,
  type ResultadoCatalogo
} from './CatalogoCacheService';

const API_URL = 'http://192.168.1.204:3000';

async function consultarProductosServidor(): Promise<Producto[]> {
  // El tiempo límite evita que una petición sin respuesta bloquee el modo offline.
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), 8000);
  try {
    const respuesta = await fetch(`${API_URL}/productos`, {
      signal: controlador.signal,
    });
    if (!respuesta.ok) throw new Error('No fue posible obtener los productos.');
    const datos = await respuesta.json();
    if (!Array.isArray(datos.productos)) {
      throw new Error('La respuesta del servidor no es válida.');
    }
    return datos.productos as Producto[];
  } finally {
    clearTimeout(temporizador);
  }
}

// Nueva versión: además de los productos informa si vienen de la caché.
export async function obtenerProductosConOrigen(): Promise<ResultadoCatalogo<Producto>> {
  return consultarCatalogoConCache<Producto>(consultarProductosServidor);
}

// Conserva la interfaz antigua, por si otro archivo ya la utiliza.
export async function obtenerProductos(): Promise<Producto[]> {
  return (await obtenerProductosConOrigen()).productos;
}
