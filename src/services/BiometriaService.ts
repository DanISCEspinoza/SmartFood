import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { obtenerTokenSesion } from './SessionService';

// Solo guarda a qué cuenta pertenece el acceso biométrico.
// Ni la huella ni la contraseña se guardan en SmartFood.
const CLAVE_USUARIO_HUELLA = 'smartfood.huella.usuario.v1';

export async function comprobarHuellaDisponible(): Promise<boolean> {
  try {
    const [hardware, registrada, tipos] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);

    if (!hardware || !registrada) return false;

    // En Android nuestro caso de uso es específicamente huella digital.
    if (Platform.OS === 'android') {
      return tipos.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
    }

    // En iOS se acepta Touch ID o Face ID, según el dispositivo.
    if (Platform.OS === 'ios') {
      return tipos.includes(LocalAuthentication.AuthenticationType.FINGERPRINT) ||
        tipos.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    }

    return false;
  } catch {
    return false;
  }
}

export async function obtenerIdVinculadoHuella(): Promise<number | null> {
  const guardado = await SecureStore.getItemAsync(CLAVE_USUARIO_HUELLA);
  if (!guardado) return null;

  const id = Number(guardado);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function accesoHuellaConfigurado(): Promise<boolean> {
  const [usuario, token] = await Promise.all([
    obtenerIdVinculadoHuella(),
    obtenerTokenSesion(),
  ]);
  // Sin una sesión vigente no existe un acceso biométrico utilizable.
  // La vigencia efectiva del JWT se comprueba luego en GET /me.
  return usuario !== null && !!token;
}

export async function solicitarVerificacionHuella(): Promise<boolean> {
  if (!(await comprobarHuellaDisponible())) return false;

  const resultado = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Verifica tu huella para entrar a SmartFood',
    promptSubtitle: 'Confirma tu identidad en este dispositivo',
    cancelLabel: 'Cancelar',
    biometricsSecurityLevel: 'strong',
    disableDeviceFallback: true,
  });

  return resultado.success;
}

export async function vincularHuellaAUsuario(idUsuario: number): Promise<void> {
  if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0) {
    throw new Error('Identificador de usuario inválido.');
  }
  await SecureStore.setItemAsync(CLAVE_USUARIO_HUELLA, String(idUsuario));
}

export async function desvincularHuella(): Promise<void> {
  await SecureStore.deleteItemAsync(CLAVE_USUARIO_HUELLA);
}
