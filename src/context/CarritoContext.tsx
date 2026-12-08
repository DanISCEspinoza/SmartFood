import {
  createContext, useContext, useEffect, useRef, useState,
  type ReactNode
} from 'react';
import { usePathname } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Producto } from '../models/Producto';
import type { CarritoItem } from '../models/CarritoItem';
import { obtenerIdUsuarioLocal } from '../services/UsuarioLocalService';

interface CarritoContextType {
  items: CarritoItem[];
  agregarProducto: (producto: Producto) => void;
  cambiarCantidad: (idProducto: number, cambio: number) => void;
  eliminarProducto: (idProducto: number) => void;
  vaciarCarrito: () => void;
  total: number;
  cantidadTotal: number;
  carritoListo: boolean;
}

const CarritoContext = createContext<CarritoContextType | undefined>(undefined);

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CarritoItem[]>([]);
  const [carritoListo, setCarritoListo] = useState(false);
  const [claveCuenta, setClaveCuenta] = useState<string | null>(null);
  const claveActual = useRef<string | null>(null);
  const escritura = useRef<Promise<void>>(Promise.resolve());
  const ruta = usePathname();

  // Comprobar la cuenta al cambiar de pantalla: evita compartir carritos entre
  // estudiante A y estudiante B al cerrar sesión e iniciar otra en el teléfono.
  useEffect(() => {
    let cancelado = false;
    const cargar = async () => {
      let nuevaClave: string | null = null;
      try {
        const id = await obtenerIdUsuarioLocal();
        nuevaClave = `@smartfood:carrito:v1:${id}`;
      } catch {
        // Sin sesión, no mostramos el carrito anterior.
      }
      if (cancelado) return;
      if (nuevaClave === claveActual.current && carritoListo) return;

      setCarritoListo(false);
      let recuperados: CarritoItem[] = [];
      if (nuevaClave) {
        try {
          const texto = await AsyncStorage.getItem(nuevaClave);
          if (texto) {
            const datos: unknown = JSON.parse(texto);
            if (Array.isArray(datos)) {
              recuperados = datos.filter((item): item is CarritoItem =>
                !!item && typeof item === 'object' &&
                !!item.producto && Number.isSafeInteger(item.producto.idProducto) &&
                Number.isInteger(item.cantidad) && item.cantidad > 0
              );
            }
          }
        } catch (e) {
          console.warn('No se pudo recuperar el carrito guardado:', e);
        }
      }
      if (cancelado) return;
      claveActual.current = nuevaClave;
      setClaveCuenta(nuevaClave);
      setItems(recuperados);
      setCarritoListo(true);
    };
    void cargar();
    return () => { cancelado = true; };
    // El usuario cambia típicamente de sesión navegando desde/a index/home.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ruta]);

  // Las escrituras se encadenan para conservar el orden si el usuario toca
  // rápidamente varias veces los botones de cantidad.
  useEffect(() => {
    if (!carritoListo || !claveCuenta) return;
    const copia = JSON.stringify(items);
    escritura.current = escritura.current
      .catch(() => {})
      .then(() => AsyncStorage.setItem(claveCuenta, copia))
      .catch(error => console.warn('No se pudo guardar el carrito:', error));
  }, [items, carritoListo, claveCuenta]);

  const agregarProducto = (producto: Producto) => {
    if (!carritoListo || !producto.disponible) return;
    setItems(actuales => {
      const existe = actuales.some(item => item.producto.idProducto === producto.idProducto);
      if (existe) return actuales.map(item =>
        item.producto.idProducto === producto.idProducto
          ? { ...item, cantidad: item.cantidad + 1 }
          : item
      );
      return [...actuales, { producto, cantidad: 1 }];
    });
  };

  const cambiarCantidad = (idProducto: number, cambio: number) => {
    if (!carritoListo) return;
    setItems(actuales => actuales
      .map(item => item.producto.idProducto === idProducto
        ? { ...item, cantidad: Math.max(0, item.cantidad + cambio) }
        : item)
      .filter(item => item.cantidad > 0));
  };

  const eliminarProducto = (idProducto: number) => {
    if (!carritoListo) return;
    setItems(actuales => actuales.filter(item => item.producto.idProducto !== idProducto));
  };

  const vaciarCarrito = () => { setItems([]); };
  const total = items.reduce((suma, item) => suma + item.producto.precio * item.cantidad, 0);
  const cantidadTotal = items.reduce((suma, item) => suma + item.cantidad, 0);

  return (
    <CarritoContext.Provider value={{
      items, agregarProducto, cambiarCantidad, eliminarProducto, vaciarCarrito,
      total, cantidadTotal, carritoListo
    }}>
      {children}
    </CarritoContext.Provider>
  );
}

export function useCarrito() {
  const contexto = useContext(CarritoContext);
  if (!contexto) throw new Error('El carrito debe utilizar CarritoProvider.');
  return contexto;
}
