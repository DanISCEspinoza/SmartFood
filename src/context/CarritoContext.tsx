import {
  createContext,
  useContext,
  useState,
  type ReactNode
} from 'react';

import type { Producto } from '../models/Producto';
import type { CarritoItem } from '../models/CarritoItem';

// Definimos las funciones de nuestro carrito
interface CarritoContextType {
  items: CarritoItem[];
  agregarProducto: (producto: Producto) => void;
  cambiarCantidad: (idProducto: number, cambio: number) => void;
  eliminarProducto: (idProducto: number) => void;
  vaciarCarrito: () => void;
  total: number;
  cantidadTotal: number;
}

// Creamos el contexto
const CarritoContext = createContext<CarritoContextType | undefined>(
  undefined
);

// Componente que compartirá el carrito
export function CarritoProvider({
  children
}: {
  children: ReactNode
}) {

  const [items, setItems] = useState<CarritoItem[]>([]);

  // Agregar un producto al carrito
  const agregarProducto = (producto: Producto) => {

    if (!producto.disponible) return;

    setItems(actuales => {

      const existe = actuales.some(
        item => item.producto.idProducto === producto.idProducto
      );

      if (existe) {

        return actuales.map(item =>
          item.producto.idProducto === producto.idProducto
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }

      return [...actuales, { producto, cantidad: 1 }];
    });
  };

  // Aumentar o disminuir una cantidad
  const cambiarCantidad = (
    idProducto: number,
    cambio: number
  ) => {

    setItems(actuales =>
      actuales
        .map(item =>
          item.producto.idProducto === idProducto
            ? { ...item, cantidad: Math.max(0, item.cantidad + cambio) }
            : item
        )
        .filter(item => item.cantidad > 0)
    );
  };

  // Eliminar un producto
  const eliminarProducto = (idProducto: number) => {

    setItems(actuales =>
      actuales.filter(
        item => item.producto.idProducto !== idProducto
      )
    );
  };

  // Vaciar completamente el carrito
  const vaciarCarrito = () => {
    setItems([]);
  };

  // Calcular el total
  const total = items.reduce(
    (acumulado, item) =>
      acumulado + item.producto.precio * item.cantidad,
    0
  );

  // Calcular la cantidad total de artículos
  const cantidadTotal = items.reduce(
    (acumulado, item) => acumulado + item.cantidad,
    0
  );

  return (
    <CarritoContext.Provider
      value={{
        items,
        agregarProducto,
        cambiarCantidad,
        eliminarProducto,
        vaciarCarrito,
        total,
        cantidadTotal
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}

// Permite utilizar el carrito desde otras pantallas
export function useCarrito() {

  const contexto = useContext(CarritoContext);

  if (!contexto) {
    throw new Error('El carrito debe utilizar CarritoProvider.');
  }

  return contexto;
}