import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Clave donde guardaremos el JWT
const TOKEN_KEY = 'smartfood_token';

// Claves utilizadas por el sistema anterior
const CLAVES_ANTIGUAS = [
  '@smartfood_usuario',
  '@smartfood_sesion',
  '@smartfood_usuario_sesion'
];

// Guardar el token después del login
export async function guardarTokenSesion(
  token: string
): Promise<void> {

  await SecureStore.setItemAsync(TOKEN_KEY, token);

  // Eliminamos los datos del sistema antiguo,
  // incluyendo posibles contraseñas en AsyncStorage
  await AsyncStorage.multiRemove(CLAVES_ANTIGUAS);
}

// Recuperar el token guardado
export async function obtenerTokenSesion():
Promise<string | null> {

  return await SecureStore.getItemAsync(TOKEN_KEY);
}

// Cerrar sesión
export async function cerrarSesion(): Promise<void> {

  await SecureStore.deleteItemAsync(TOKEN_KEY);
}