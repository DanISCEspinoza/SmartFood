import { useEffect, useState } from 'react';

import type { Producto } from '../models/Producto';
import { obtenerProductos } from '../services/ProductoService';

export function useProductosViewModel() {

  // Lista de productos
  const [productos, setProductos] = useState<Producto[]>([]);

  // Estado de carga
  const [cargando, setCargando] = useState(true);

  // Mensaje de error
  const [error, setError] = useState('');

  // Permite solicitar nuevamente los productos
  const [intento, setIntento] = useState(0);

  useEffect(() => {

    let activo = true;

    const consultarProductos = async () => {

      try {

        // Solicitamos los productos al backend
        const resultado = await obtenerProductos();

        if (activo) {
          setProductos(resultado);
          setError('');
        }

      } catch (error) {

        console.error('Error al cargar productos:', error);

        if (activo) {
          setError(
            'No fue posible cargar los productos de la cafetería.'
          );
        }

      } finally {

        if (activo) {
          setCargando(false);
        }
      }
    };

    consultarProductos();

    return () => {
      activo = false;
    };

  }, [intento]);

  // Función para reintentar la consulta
  const cargarProductos = () => {

    setCargando(true);
    setError('');

    // Provocamos una nueva consulta
    setIntento(valor => valor + 1);
  };

  return {
    productos,
    cargando,
    error,
    cargarProductos
  };
}