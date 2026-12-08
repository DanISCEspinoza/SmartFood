import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import type { Producto } from '../models/Producto';
import { obtenerProductosConOrigen } from '../services/ProductoService';

export function useProductosViewModel() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const [origenCatalogo, setOrigenCatalogo] = useState<'servidor' | 'cache' | null>(null);
  const [fechaCache, setFechaCache] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    const consultarProductos = async () => {
      try {
        const resultado = await obtenerProductosConOrigen();
        if (!activo) return;
        setProductos(resultado.productos);
        setOrigenCatalogo(resultado.origen);
        setFechaCache(resultado.guardadoEn);
        setError('');
        if (resultado.origen === 'cache') {
          // Aviso visible sin tener que reescribir la pantalla actual de productos.
          Alert.alert(
            'Catálogo guardado',
            'Sin conexión con SmartFood. Puedes preparar tu carrito, pero precios y disponibilidad se confirmarán al sincronizar.'
          );
        }
      } catch (e) {
        if (!activo) return;
        setError('No fue posible cargar el catálogo. Conéctate una vez para guardarlo.');
        setProductos([]);
        setOrigenCatalogo(null);
        setFechaCache(null);
      } finally {
        if (activo) setCargando(false);
      }
    };
    void consultarProductos();
    return () => { activo = false; };
  }, [intento]);

  const cargarProductos = () => {
    setCargando(true);
    setError('');
    setIntento(valor => valor + 1);
  };

  return {
    productos, cargando, error, cargarProductos, origenCatalogo, fechaCache
  };
}
