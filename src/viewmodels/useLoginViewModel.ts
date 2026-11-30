import { router } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";

import { iniciarSesionApi } from "../services/ApiAuthService";

import { guardarTokenSesion } from "../services/SessionService";

export function useLoginViewModel() {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");

  const login = async () => {
    // Verificamos que los campos no estén vacíos
    if (!correo.trim() || !contrasena.trim()) {
      Alert.alert("Datos incompletos", "Ingresa tu correo y contraseña.");

      return;
    }

    try {
      // Enviamos las credenciales a Express
      const resultado = await iniciarSesionApi({
        correo,
        contrasena,
      });

      // Comprobamos si las credenciales son correctas
      if (!resultado) {
        Alert.alert("Acceso incorrecto", "Correo o contraseña incorrectos.");

        return;
      }

      // Guardamos el JWT mediante SecureStore
      await guardarTokenSesion(resultado.token);

      // Navegamos a la pantalla principal
      router.replace("/home");
    } catch (error) {
      console.error("Error al iniciar sesión:", error);

      Alert.alert("Error", "No fue posible iniciar sesión.");
    }
  };

  return {
    correo,
    contrasena,

    setCorreo,
    setContrasena,

    login,
  };
}