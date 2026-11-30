import { Producto } from '../models/Producto';

// Dirección de nuestro backend
const API_URL = 'http://192.168.1.204:3000';

// Obtener los productos disponibles
export async function obtenerProductos(): Promise<Producto[]> {

  // Hacemos la petición al servidor
  const respuesta = await fetch(`${API_URL}/productos`);

  // Verificamos que la petición haya funcionado
  if (!respuesta.ok) {
    throw new Error('No fue posible obtener los productos.');
  }

  // Convertimos la respuesta JSON
  const datos = await respuesta.json();

  // Comprobamos que recibimos un arreglo
  if (!Array.isArray(datos.productos)) {
    throw new Error('La respuesta del servidor no es válida.');
  }

  // Devolvemos los productos
  return datos.productos as Producto[];
}