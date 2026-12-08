import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { obtenerTokenSesion } from "../services/SessionService";

// La misma dirección utilizada en PedidoService.ts y ColaPedidosService.ts.
const API_URL = "http://192.168.1.204:3000";

type RespuestaPerfil = {
  usuario?: {
    rol?: string;
  };
};

export function useAccesoCafeteriaViewModel() {
  const [puedeVerCola, setPuedeVerCola] = useState(false);
  const [puedeVerMisPedidos, setPuedeVerMisPedidos] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      const comprobarRol = async () => {
        // Por seguridad, ocultamos el botón mientras verificamos el rol.
        setPuedeVerCola(false);
        setPuedeVerMisPedidos(false);

        try {
          const token = await obtenerTokenSesion();
          if (!token) return;

          const respuesta = await fetch(`${API_URL}/me`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (!respuesta.ok) return;

          const datos: RespuestaPerfil = await respuesta.json();
          const rol = datos.usuario?.rol;

          if (activo) {
            setPuedeVerCola(rol === "empleado" || rol === "administrador");
            setPuedeVerMisPedidos(rol === "cliente");
          }
        } catch (error) {
          // Un error de red nunca habilita funciones de personal.
          console.warn("No se pudo comprobar el rol de la sesión:", error);
        }
      };

      void comprobarRol();

      return () => {
        activo = false;
      };
    }, []),
  );

  const abrirCola = () => {
    router.push("/colaPedidos");
  };

  const abrirMisPedidos = () => {
    router.push("/misPedidos");
  };

  return { puedeVerCola, abrirCola, puedeVerMisPedidos, abrirMisPedidos };
}
