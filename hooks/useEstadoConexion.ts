import { useNetInfo } from '@react-native-community/netinfo';

/**
 * Indica conectividad del dispositivo, NO garantiza que Express responda.
 * La consulta de la API debe tener su propio manejo de errores.
 */
export function useEstadoConexion() {
  const red = useNetInfo();
  const comprobando = red.isConnected === null;
  const sinConexion = red.isConnected === false || red.isInternetReachable === false;

  return { sinConexion, comprobando };
}
