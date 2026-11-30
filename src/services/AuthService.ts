import AsyncStorage from '@react-native-async-storage/async-storage'; //npx expo install @react-native-async-storage/async-storage
import { Usuario } from '../models/Usuario';
import { Credenciales } from '../models/Credenciales';

const USUARIO_KEY = '@smartfood_usuario';
const SESION_KEY = '@smartfood_sesion';

export async function registrarUsuario(
  usuario: Usuario
): Promise<void> {
  await AsyncStorage.setItem(
    USUARIO_KEY,
    JSON.stringify(usuario)
  );
}

export async function iniciarSesion(
  credenciales: Credenciales
): Promise<Usuario | null> {

  const datos = await AsyncStorage.getItem(USUARIO_KEY);

  if (!datos) {
    return null;
  }

  const usuario: Usuario = JSON.parse(datos);

  const correoCorrecto =
    usuario.correo.toLowerCase() ===
    credenciales.correo.trim().toLowerCase();

  const contrasenaCorrecta =
    usuario.contrasena === credenciales.contrasena;

  if (correoCorrecto && contrasenaCorrecta) {
    await AsyncStorage.setItem(
      SESION_KEY,
      usuario.correo
    );

    return usuario;
  }

  return null;
}

export async function obtenerUsuarioSesion():
Promise<Usuario | null> {

  const correoSesion =
    await AsyncStorage.getItem(SESION_KEY);

  const datos =
    await AsyncStorage.getItem(USUARIO_KEY);

  if (!correoSesion || !datos) {
    return null;
  }

  const usuario: Usuario = JSON.parse(datos);

  if (usuario.correo !== correoSesion) {
    return null;
  }

  return usuario;
}

export async function cerrarSesion(): Promise<void> {
  await AsyncStorage.removeItem(SESION_KEY);
}