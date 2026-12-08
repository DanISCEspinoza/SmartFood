import { obtenerTokenSesion } from './SessionService';

// Mantener sincronizada esta IP con ApiAuthService.ts y PedidoService.ts.
const API_URL = 'http://192.168.1.204:3000';

export interface DetalleCola {
  idProducto: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface PedidoCola {
  idPedido: number;
  folio: string;
  estado: 'recibido' | 'en_preparacion' | 'listo';
  total: number;
  fechaPedido: string;
  nombreCliente: string;
  detalles: DetalleCola[];
}

interface RespuestaCola {
  mensaje?: string;
  pedidos?: PedidoCola[];
}

export async function consultarColaPedidos(): Promise<PedidoCola[]> {
  const token = await obtenerTokenSesion();
  if (!token) {
    throw new Error('Tu sesión no está disponible. Inicia sesión nuevamente.');
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/pedidos/cola`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  } catch {
    throw new Error('No hay conexión con el servidor de SmartFood.');
  }

  const datos: RespuestaCola = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (respuesta.status === 401) {
      throw new Error('Tu sesión expiró o tu cuenta no está disponible.');
    }
    if (respuesta.status === 403) {
      throw new Error('Esta sección es solo para empleados y administradores.');
    }
    throw new Error(datos.mensaje ?? 'No fue posible cargar la cola de pedidos.');
  }
  if (!Array.isArray(datos.pedidos)) {
    throw new Error('La respuesta de la cola no tiene el formato esperado.');
  }
  return datos.pedidos;
}
