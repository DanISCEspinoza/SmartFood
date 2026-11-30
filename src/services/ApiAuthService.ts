import type { Credenciales } from '../models/Credenciales';

// Dirección del backend en nuestra red local.
const API_URL = 'http://192.168.1.204:3000';

// Estructura del usuario que devuelve Express.
export type UsuarioApi = {
  idUsuario: number;
  nombre: string;
  apellido: string;
  correo: string;
  rol: 'cliente' | 'empleado' | 'administrador';
};

type RespuestaLogin = {
  mensaje: string;
  usuario?: UsuarioApi;
  token?: string;
};

export type ResultadoLogin = {
  usuario: UsuarioApi;
  token: string;
};

// Iniciar sesión utilizando MySQL.
export async function iniciarSesionApi(
  credenciales: Credenciales
): Promise<ResultadoLogin | null> {

  const respuesta = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      correo: credenciales.correo,
      contrasena: credenciales.contrasena
    })
  });

  // Credenciales incorrectas
  if (respuesta.status === 401) {
    return null;
  }

  // Otros errores
  if (!respuesta.ok) {
    throw new Error('Error al conectar con el servidor.');
  }

  const datos: RespuestaLogin = await respuesta.json();

  // Comprobamos que llegaron el usuario y el token
  if (!datos.usuario || !datos.token) {
    throw new Error('La respuesta del servidor está incompleta.');
  }

  return {
    usuario: datos.usuario,
    token: datos.token
  };
}

export type DatosRegistro = {
  nombre: string;
  apellido: string;
  correo: string;
  contrasena: string;
};

// Registrar un nuevo usuario en MySQL
export async function registrarUsuarioApi(
  datos: DatosRegistro
): Promise<UsuarioApi> {

  // Enviamos los datos al backend
  const respuesta = await fetch(`${API_URL}/usuarios`, {
    method: 'POST',

    headers: {
      'Content-Type': 'application/json'
    },

    body: JSON.stringify(datos)
  });

  // Leemos la respuesta de Express
  const resultado = await respuesta.json();

  // Si ocurrió algún error, mostramos el mensaje
  if (!respuesta.ok) {
    throw new Error(
      resultado.mensaje || 'No se pudo registrar al usuario.'
    );
  }

  // Comprobamos que el servidor devolvió el usuario
  if (!resultado.usuario) {
    throw new Error('No se recibieron los datos del usuario.');
  }

  return resultado.usuario as UsuarioApi;
}

export async function obtenerUsuarioApi(
  token: string
): Promise<UsuarioApi | null> {

  const respuesta = await fetch(`${API_URL}/me`, {
    method: 'GET',

    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  // Token inválido o expirado
  if (respuesta.status === 401) {
    return null;
  }

  // Otros errores del servidor
  if (!respuesta.ok) {
    throw new Error('No fue posible verificar la sesión.');
  }

  const datos: { usuario?: UsuarioApi } =
    await respuesta.json();

  if (!datos.usuario) {
    throw new Error('No se recibieron los datos del usuario.');
  }

  return datos.usuario;
}