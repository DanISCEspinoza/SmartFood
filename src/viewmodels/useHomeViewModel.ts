
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert } from "react-native";

import {
  cerrarSesion,
  obtenerTokenSesion
} from "../services/SessionService";

import {
  obtenerUsuarioApi
} from "../services/ApiAuthService";

import {
  OPCIONES_INICIO,
  TipoOpcion
} from "../models/InicioModel";

import { useCarrito } from '../context/CarritoContext';

export function useHomeViewModel() {

  const [nombreUsuario, setNombreUsuario] = useState("Usuario");
  const [verificandoSesion, setVerificandoSesion] = useState(true);
  const { vaciarCarrito } = useCarrito();

  useEffect(() => {

    let activo = true;

    const validarSesion = async () => {

      try {

        // Recuperamos el JWT del dispositivo
        const token = await obtenerTokenSesion();

        if (!activo) return;

        // Si no hay token, regresamos al login
        if (!token) {
          router.replace("/");
          return;
        }

        // Preguntamos al servidor si la sesión es válida
        const usuario = await obtenerUsuarioApi(token);

        if (!activo) return;

        // Si el servidor rechaza el token
        if (!usuario) {

          await cerrarSesion();

          if (activo) {
            router.replace("/");
          }

          return;
        }

        // Mostramos el nombre del estudiante
        setNombreUsuario(usuario.nombre);

      } catch (error) {

        console.error("Error al verificar sesión:", error);

        if (activo) {

          Alert.alert(
            "Error de conexión",
            "No se pudo verificar tu sesión."
          );

          // No borramos el token si solo falló la red
          router.replace("/");
        }

      } finally {

        if (activo) {
          setVerificandoSesion(false);
        }
      }
    };

    validarSesion();

    return () => {
      activo = false;
    };

  }, []);

  // Opciones de la pantalla de bienvenida
  const seleccionarOpcion = (opcion: TipoOpcion) => {

    switch (opcion) {

      case "pedido":
        router.push('/productos');
        break;

      case "saldo":
        Alert.alert(
          "Próximamente",
          "La recarga de saldo se implementará posteriormente."
        );
        break;

      case "configuracion":
        Alert.alert(
          "Próximamente",
          "La configuración se implementará posteriormente."
        );
        break;
    }
  };

  // Cerrar sesión
  const logout = async () => {

    try {

      await cerrarSesion();

      vaciarCarrito();

      router.replace("/");

    } catch (error) {

      Alert.alert(
        "Error",
        "No se pudo cerrar la sesión."
      );
    }
  };

  return {
    nombreUsuario,
    verificandoSesion,
    opciones: OPCIONES_INICIO,
    seleccionarOpcion,
    logout
  };
}