import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE_CATALOGO = '@smartfood/catalogo/v1';

type CatalogoGuardado<T> = {
  productos: T[];
  guardadoEn: string;
};

export type ResultadoCatalogo<T> = {
  productos: T[];
  origen: 'servidor' | 'cache';
  guardadoEn: string;
};

/**
 * Utiliza la función de consulta REAL que ya tiene SmartFood.
 * Si la API falla, recupera el último catálogo descargado.
 * Las promociones/precios cacheados son informativos: al crear un
 * pedido, el backend debe revalidar precio y disponibilidad.
 */
export async function consultarCatalogoConCache<T>(
  consultarServidor: () => Promise<T[]>,
): Promise<ResultadoCatalogo<T>> {
  try {
    const productos = await consultarServidor();
    if (!Array.isArray(productos)) {
      throw new Error('La API no devolvió una lista de productos.');
    }

    const guardadoEn = new Date().toISOString();
    const copia: CatalogoGuardado<T> = { productos, guardadoEn };

    // Si el almacenamiento local falla, aún podemos mostrar datos frescos.
    try {
      await AsyncStorage.setItem(CLAVE_CATALOGO, JSON.stringify(copia));
    } catch {
      // No ocultar una consulta online correcta por un fallo de caché.
    }

    return { productos, origen: 'servidor', guardadoEn };
  } catch (error) {
    try {
      const texto = await AsyncStorage.getItem(CLAVE_CATALOGO);
      if (texto) {
        const copia = JSON.parse(texto) as CatalogoGuardado<T>;
        if (copia && Array.isArray(copia.productos) && typeof copia.guardadoEn === 'string') {
          return {
            productos: copia.productos,
            origen: 'cache',
            guardadoEn: copia.guardadoEn,
          };
        }
      }
    } catch {
      // Caché inaccesible o corrupta: mantener el error original.
    }
    throw error;
  }
}

export async function borrarCacheCatalogo(): Promise<void> {
  await AsyncStorage.removeItem(CLAVE_CATALOGO);
}
