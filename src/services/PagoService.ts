import * as Crypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { obtenerTokenSesion } from './SessionService';

// Mantener la misma IP que PedidoService.ts
const API_URL = 'http://192.168.1.204:3000';

export type MetodoPagoDemo = 'tarjeta' | 'saldo';
export type ResultadoTarjetaDemo = 'aprobado' | 'rechazado';

export interface ResultadoPago {
  mensaje: string;
  estadoPedido: string;
  pago: {
    idPago: number;
    idPedido: number;
    metodoPago: MetodoPagoDemo;
    monto: number;
    estadoPago: 'pendiente' | 'confirmado' | 'rechazado' | 'cancelado';
  };
}

type IntentoPagoGuardado = {
  clave: string;
  cuerpo: string;
};

/**
 * Pago de DEMOSTRACIÓN, no procesa tarjetas ni dinero bancario.
 * Conserva el mismo Idempotency-Key si no se conoce el resultado de la red.
 */
export async function pagarPedidoDemo(
  idPedido: number,
  metodoPago: MetodoPagoDemo,
  resultadoTarjeta?: ResultadoTarjetaDemo
): Promise<ResultadoPago> {
  if (!Number.isSafeInteger(idPedido) || idPedido <= 0) {
    throw new Error('El identificador del pedido no es válido.');
  }

  const token = await obtenerTokenSesion();
  if (!token) {
    throw new Error('Tu sesión expiró. Inicia sesión nuevamente.');
  }

  const solicitud = metodoPago === 'tarjeta'
    ? { metodoPago, resultadoDemo: resultadoTarjeta }
    : { metodoPago };
  if (metodoPago === 'tarjeta' && !['aprobado', 'rechazado'].includes(resultadoTarjeta ?? '')) {
    throw new Error('Elige un resultado de demostración.');
  }

  const cuerpo = JSON.stringify(solicitud);
  const claveAlmacen = `smartfood:intento-pago:${idPedido}`;
  const anterior = await AsyncStorage.getItem(claveAlmacen);
  let intento: IntentoPagoGuardado;

  if (anterior) {
    try {
      intento = JSON.parse(anterior) as IntentoPagoGuardado;
    } catch {
      throw new Error('El pago pendiente está dañado; no es seguro generar un pago nuevo.');
    }
    if (typeof intento.clave !== 'string' || typeof intento.cuerpo !== 'string') {
      throw new Error('El pago pendiente no tiene un formato válido.');
    }
    if (intento.cuerpo !== cuerpo) {
      throw new Error(
        'Existe un intento de pago sin respuesta definitiva. Repite el mismo método y resultado para recuperarlo.'
      );
    }
  } else {
    intento = {
      clave: `smartfood-${Crypto.randomUUID()}`,
      cuerpo
    };
    // Guardar ANTES de enviar: clave reutilizable ante caídas de red.
    await AsyncStorage.setItem(claveAlmacen, JSON.stringify(intento));
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/pedidos/${idPedido}/pagos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'Idempotency-Key': intento.clave
      },
      body: intento.cuerpo
    });
  } catch {
    throw new Error(
      'No recibimos respuesta del servidor. El intento quedó guardado; presiona de nuevo para recuperar el resultado.'
    );
  }

  const datos = await respuesta.json().catch(() => ({})) as Partial<ResultadoPago>;
  if (!respuesta.ok) {
    // 401, 409, 5xx: conservar la clave. Puede haber resultado incierto.
    // 400/404: petición inválida o pedido inexistente; permitir corregir.
    if (respuesta.status === 400 || respuesta.status === 404) {
      await AsyncStorage.removeItem(claveAlmacen);
    }
    if (respuesta.status === 401) {
      throw new Error('Tu sesión expiró. Inicia sesión nuevamente para recuperar este intento.');
    }
    throw new Error(datos.mensaje ?? 'No fue posible completar el pago de demostración.');
  }

  if (!datos.pago || typeof datos.estadoPedido !== 'string') {
    // No liberar clave si la respuesta no es inequívoca.
    throw new Error('No llegó una confirmación válida. Vuelve a intentar con el mismo método.');
  }

  // Tanto confirmado como rechazado son resultados DEFINITIVOS del intento.
  if (datos.pago.estadoPago === 'confirmado' || datos.pago.estadoPago === 'rechazado') {
    await AsyncStorage.removeItem(claveAlmacen);
  }
  return datos as ResultadoPago;
}
