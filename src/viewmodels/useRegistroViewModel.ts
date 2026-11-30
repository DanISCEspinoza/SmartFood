import { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';

import {
  registrarUsuarioApi
} from '../services/ApiAuthService';

export function useRegistroViewModel() {

  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');

  const registrar = async () => {

    // Limpiamos los espacios de los campos
    const nombreLimpio = nombre.trim();
    const apellidoLimpio = apellidos.trim();
    const correoLimpio = correo.trim().toLowerCase();

    // Validamos que no existan campos vacíos
    if (
      !nombreLimpio ||
      !apellidoLimpio ||
      !correoLimpio ||
      !contrasena.trim()
    ) {
      Alert.alert(
        'Datos incompletos',
        'Por favor completa todos los campos.'
      );
      return;
    }

    // Validamos el formato del correo
    const expresionCorreo =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!expresionCorreo.test(correoLimpio)) {
      Alert.alert(
        'Correo inválido',
        'Introduce un correo electrónico válido.'
      );
      return;
    }

    // Comprobamos los límites de MySQL
    if (
      nombreLimpio.length > 80 ||
      apellidoLimpio.length > 50 ||
      correoLimpio.length > 150
    ) {
      Alert.alert(
        'Datos demasiado largos',
        'Revisa la longitud de los campos.'
      );
      return;
    }

    // Validamos la longitud mínima de contraseña
    if (contrasena.length < 8) {
      Alert.alert(
        'Contraseña inválida',
        'La contraseña debe tener al menos 8 caracteres.'
      );
      return;
    }

    try {

      // Registramos al usuario mediante nuestra API
      await registrarUsuarioApi({
        nombre: nombreLimpio,
        apellido: apellidoLimpio,
        correo: correoLimpio,
        contrasena: contrasena
      });

      Alert.alert(
        'Registro exitoso',
        'Tu cuenta ha sido creada correctamente.',
        [
          {
            text: 'Iniciar sesión',
            onPress: () => router.replace('/')
          }
        ]
      );

    } catch (error) {

      // Mostramos el mensaje enviado por el backend
      const mensaje = error instanceof Error
        ? error.message
        : 'No fue posible registrar al usuario.';

      Alert.alert(
        'Error al registrarse',
        mensaje
      );
    }
  };

  return {
    nombre,
    apellidos,
    correo,
    contrasena,

    setNombre,
    setApellidos,
    setCorreo,
    setContrasena,

    registrar
  };
}