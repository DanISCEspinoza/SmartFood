import { obtenerTokenSesion } from './SessionService';

/**
 * Lee el SUB del JWT solo para SEPARAR DATOS LOCALES POR CUENTA.
 * No verifica la firma y JAMÁS autoriza acciones: eso lo hace Express.
 */
export function obtenerIdLocalDelToken(token: string): number {
  const parte = token.split('.')[1];
  if (!parte) throw new Error('Tu sesión no tiene un formato válido.');

  const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const base64 = parte.replace(/-/g, '+').replace(/_/g, '/');
  let acumulado = 0;
  let bits = 0;
  let texto = '';

  for (const caracter of base64) {
    if (caracter === '=') break;
    const valor = caracteres.indexOf(caracter);
    if (valor < 0) throw new Error('No se pudo leer la sesión local.');
    acumulado = (acumulado << 6) | valor;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      texto += String.fromCharCode((acumulado >> bits) & 255);
    }
  }

  let sub: unknown;
  try {
    sub = (JSON.parse(texto) as { sub?: unknown }).sub;
  } catch {
    throw new Error('No se pudo leer la sesión local.');
  }
  const id = typeof sub === 'string' && /^\d+$/.test(sub) ? Number(sub) : sub;
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) {
    throw new Error('No se pudo identificar el usuario de la sesión.');
  }
  return id;
}

export async function obtenerIdUsuarioLocal(): Promise<number> {
  const token = await obtenerTokenSesion();
  if (!token) throw new Error('Inicia sesión para continuar.');
  return obtenerIdLocalDelToken(token);
}
