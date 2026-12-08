import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ProductoPedido = {
  idProducto: number;
  cantidad: number;
};

type PedidoPendiente = {
  clave: string;
  productos: ProductoPedido[];
};

const STORAGE_KEY = 'smartfood:pedido-pendiente:v1';

export async function obtenerClavePedido(
  productos: ProductoPedido[]
): Promise<string> {

  const productosOrdenados = [...productos].sort(
    (a, b) => a.idProducto - b.idProducto
  );

  const almacenado = await AsyncStorage.getItem(STORAGE_KEY);

  if (almacenado) {
    const pendiente: PedidoPendiente = JSON.parse(almacenado);

    if (
      JSON.stringify(pendiente.productos) !==
      JSON.stringify(productosOrdenados)
    ) {
      throw new Error(
        'Existe un pedido pendiente de confirmar. ' +
        'Debes recuperar su resultado antes de crear otro.'
      );
    }

    return pendiente.clave;
  }

  const clave = `smartfood-${Crypto.randomUUID()}`;

  const pendiente: PedidoPendiente = {
    clave,
    productos: productosOrdenados
  };

  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(pendiente)
  );

  return clave;
}

export async function completarPedido(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}