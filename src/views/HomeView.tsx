import { router } from "expo-router";

import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { useAccesoCafeteriaViewModel } from "../viewmodels/useAccesoCafeteriaViewModel";
import { useHomeViewModel } from "../viewmodels/useHomeViewModel";

export default function HomeView() {
  const vm = useHomeViewModel();
  const { puedeVerCola, abrirCola, puedeVerMisPedidos, abrirMisPedidos } =
    useAccesoCafeteriaViewModel();

  return (
    <View style={styles.container}>
      {/* Logo del Tecnológico */}
      <Image
        source={require("../../assets/images/teclogo.png")}
        style={styles.logo}
        resizeMode="contain"
      />

      {/* Mensaje de bienvenida */}
      <Text style={styles.bienvenido}>Bienvenido</Text>

      <Text style={styles.usuario}>{vm.nombreUsuario}</Text>

      {/* Botón para iniciar pedido */}
      <Pressable
        style={[styles.boton, styles.botonPedido]}
        onPress={() => vm.seleccionarOpcion("pedido")}
      >
        <Text style={styles.textoBoton}>Iniciar pedido</Text>
      </Pressable>

      {/* Seguimiento de pedidos propio, visible para estudiantes */}
      {puedeVerMisPedidos && (
        <Pressable
          style={[styles.boton, styles.botonMisPedidos]}
          onPress={abrirMisPedidos}
        >
          <Text style={styles.textoBotonMisPedidos}>Mis pedidos</Text>
        </Pressable>
      )}

      {/* HU12: pedidos locales disponibles aunque Express no responda */}
      <Pressable
        style={[styles.boton, styles.botonOffline]}
        onPress={() => router.push("/pedidosPendientes")}
      >
        <Text style={styles.textoBotonOffline}>
          Pedidos guardados / Sin conexión
        </Text>
      </Pressable>

      {/* Acceso visible únicamente para personal autorizado */}
      {puedeVerCola && (
        <Pressable
          style={[styles.boton, styles.botonCafeteria]}
          onPress={abrirCola}
        >
          <Text style={styles.textoBotonCafeteria}>Pedidos de cafetería</Text>
        </Pressable>
      )}

      {/* Botón para recargar saldo */}
      <Pressable
        style={[styles.boton, styles.botonSaldo]}
        onPress={() => vm.seleccionarOpcion("saldo")}
      >
        <Text style={styles.textoBoton}>Recarga de saldo</Text>
      </Pressable>

      {/* Botón para configuración */}
      <Pressable
        style={[styles.boton, styles.botonConfiguracion]}
        onPress={() => vm.seleccionarOpcion("configuracion")}
      >
        <Text style={styles.textoBoton}>Configuración</Text>
      </Pressable>

      {/* Cerrar sesión */}
      <Pressable onPress={vm.logout}>
        <Text style={styles.cerrarSesion}>Cerrar sesión</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
  },

  logo: {
    width: "90%",
    height: 200,
    marginBottom: 20,
  },

  bienvenido: {
    fontSize: 32,
    fontWeight: "bold",
    marginTop: 10,
  },

  usuario: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 30,
  },

  boton: {
    width: "75%",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 16,
  },

  botonPedido: {
    backgroundColor: "#00E63C",
  },

  botonMisPedidos: {
    backgroundColor: "#DDF3E6",
  },

  botonOffline: {
    backgroundColor: "#DCE9FF",
  },

  textoBotonOffline: {
    fontWeight: "bold",
    fontSize: 15,
    color: "#174B88",
  },

  botonCafeteria: {
    backgroundColor: "#173D2B",
  },

  botonSaldo: {
    backgroundColor: "#FF9418",
  },

  botonConfiguracion: {
    backgroundColor: "#304BD9",
  },

  textoBoton: {
    fontWeight: "bold",
    fontSize: 17,
    color: "black",
  },

  textoBotonMisPedidos: {
    fontWeight: "bold",
    fontSize: 17,
    color: "#173D2B",
  },

  textoBotonCafeteria: {
    fontWeight: "bold",
    fontSize: 17,
    color: "white",
  },

  cerrarSesion: {
    marginTop: 8,
    fontSize: 16,
  },
});
