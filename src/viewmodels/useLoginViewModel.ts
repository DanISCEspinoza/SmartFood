import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert } from "react-native";

import {
  iniciarSesionApi,
  obtenerUsuarioApi,
} from "../services/ApiAuthService";
import {
  accesoHuellaConfigurado,
  comprobarHuellaDisponible,
  desvincularHuella,
  obtenerIdVinculadoHuella,
  solicitarVerificacionHuella,
  vincularHuellaAUsuario,
} from "../services/BiometriaService";
import {
  cerrarSesion,
  guardarTokenSesion,
  obtenerTokenSesion,
} from "../services/SessionService";

export function useLoginViewModel() {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [cargando, setCargando] = useState(false);

  const [biometriaDisponible, setBiometriaDisponible] = useState(false);
  const [activarHuella, setActivarHuella] = useState(false);
  const [huellaConfigurada, setHuellaConfigurada] = useState(false);

  useEffect(() => {
    let activo = true;

    const consultar = async () => {
      try {
        const disponible = await comprobarHuellaDisponible();
        const configurada = disponible && (await accesoHuellaConfigurado());

        if (activo) {
          setBiometriaDisponible(disponible);
          setHuellaConfigurada(configurada);
        }
      } catch {
        if (activo) {
          setBiometriaDisponible(false);
          setHuellaConfigurada(false);
        }
      }
    };

    void consultar();
    return () => {
      activo = false;
    };
  }, []);

  const login = async () => {
    if (cargando) return;
    if (!correo.trim() || !contrasena.trim()) {
      Alert.alert("Datos incompletos", "Ingresa tu correo y contraseña.");
      return;
    }

    setCargando(true);
    try {
      const resultado = await iniciarSesionApi({
        correo: correo.trim(),
        contrasena,
      });

      if (!resultado) {
        Alert.alert("Acceso incorrecto", "Correo o contraseña incorrectos.");
        return;
      }

      // La sesión continúa dependiendo del JWT emitido por Express.
      await guardarTokenSesion(resultado.token);

      // Una sesión de otra cuenta jamás debe heredar el vínculo anterior.
      await desvincularHuella();
      setHuellaConfigurada(false);
      setContrasena("");

      if (activarHuella && biometriaDisponible) {
        try {
          const autorizada = await solicitarVerificacionHuella();
          if (autorizada) {
            await vincularHuellaAUsuario(resultado.usuario.idUsuario);
          } else {
            Alert.alert(
              "Huella no activada",
              "Entraste con contraseña. Puedes activar la huella en tu próximo inicio de sesión.",
            );
          }
        } catch {
          Alert.alert(
            "Huella no activada",
            "No se pudo guardar la preferencia biométrica.",
          );
        }
      }

      router.replace("/home");
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      Alert.alert(
        "Error",
        "No fue posible iniciar sesión. Comprueba la conexión con SmartFood.",
      );
    } finally {
      setCargando(false);
    }
  };

  const loginConHuella = async () => {
    if (cargando) return;
    setCargando(true);
    try {
      const [token, usuarioVinculado] = await Promise.all([
        obtenerTokenSesion(),
        obtenerIdVinculadoHuella(),
      ]);

      if (!token || usuarioVinculado === null) {
        setHuellaConfigurada(false);
        Alert.alert(
          "Sesión no disponible",
          "Inicia sesión con correo y contraseña.",
        );
        return;
      }

      const correcta = await solicitarVerificacionHuella();
      if (!correcta) {
        Alert.alert(
          "Acceso cancelado",
          "No se autorizó la huella. Puedes usar tu contraseña.",
        );
        return;
      }

      // Verificamos el JWT de nuevo en Express. La huella NO crea un token.
      let usuario;
      try {
        usuario = await obtenerUsuarioApi(token);
      } catch {
        Alert.alert(
          "Sin conexión",
          "Necesitamos comunicarnos con SmartFood para verificar la sesión.",
        );
        return;
      }

      if (!usuario || usuario.idUsuario !== usuarioVinculado) {
        await cerrarSesion();
        await desvincularHuella();
        setHuellaConfigurada(false);
        Alert.alert(
          "Sesión vencida",
          "Vuelve a iniciar sesión con correo y contraseña.",
        );
        return;
      }

      router.replace("/home");
    } catch (error) {
      console.error("Error de autenticación biométrica:", error);
      Alert.alert(
        "Huella no disponible",
        "No se pudo comprobar tu huella. Utiliza tu contraseña.",
      );
    } finally {
      setCargando(false);
    }
  };

  return {
    correo,
    contrasena,
    cargando,
    biometriaDisponible,
    activarHuella,
    huellaConfigurada,
    setCorreo,
    setContrasena,
    setActivarHuella,
    login,
    loginConHuella,
  };
}
