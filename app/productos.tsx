import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router } from "expo-router";

import { useProductosViewModel } from "../src/viewmodels/useProductosViewModel";

import { useCarrito } from "../src/context/CarritoContext";

export default function ProductosScreen() {
  const { productos, cargando, error, cargarProductos } =
    useProductosViewModel();

  const { agregarProducto, cantidadTotal, total } = useCarrito();

  // Pantalla de carga
  if (cargando) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color="#008F5A" />
        <Text style={styles.mensaje}>Cargando productos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.contenedor}>
      {/* Encabezado */}
      <Pressable onPress={() => router.back()}>
        <Text style={styles.volver}>← Volver</Text>
      </Pressable>

      <Text style={styles.titulo}>Menú SmartFood</Text>

      <Text style={styles.subtitulo}>
        Productos disponibles en la cafetería
      </Text>

      <Pressable
        style={styles.resumenCarrito}
        onPress={() => router.push('/carrito')}
      >
        <Text style={styles.textoCarrito}>
          🛒 Ver carrito ({cantidadTotal})
        </Text>

        <Text style={styles.textoCarrito}>
          ${total.toFixed(2)}
        </Text>
      </Pressable>

      {/* Mensaje si ocurre un error */}
      {error ? (
        <View style={styles.centroContenido}>
          <Text style={styles.mensaje}>{error}</Text>

          <Pressable style={styles.boton} onPress={cargarProductos}>
            <Text style={styles.textoBoton}>Reintentar</Text>
          </Pressable>
        </View>
      ) : (
        /* Lista de productos */
        <FlatList
          data={productos}
          keyExtractor={(item) => item.idProducto.toString()}
          contentContainerStyle={styles.lista}
          ListEmptyComponent={
            <Text style={styles.mensaje}>
              No hay productos disponibles por ahora.
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.tarjeta}>
              <Text style={styles.categoria}>{item.categoria}</Text>

              <Text style={styles.nombre}>{item.nombre}</Text>

              <Text style={styles.descripcion}>
                {item.descripcion || "Sin descripción"}
              </Text>

              <Text style={styles.precio}>${item.precio.toFixed(2)}</Text>
            
              <Pressable
                style={styles.boton}
                onPress={() => agregarProducto(item)}
              >
                <Text style={styles.textoBoton}>
                  + Agregar al carrito
                </Text>
              </Pressable>
            
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: "#F5F7F5",
    paddingHorizontal: 20,
    paddingTop: 45,
  },

  centro: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F7F5",
  },

  centroContenido: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  volver: {
    color: "#008F5A",
    fontSize: 16,
    marginBottom: 20,
  },

  titulo: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#173D2B",
  },

  subtitulo: {
    fontSize: 14,
    color: "#666666",
    marginBottom: 20,
    marginTop: 6,
  },

  lista: {
    paddingBottom: 25,
  },

  tarjeta: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8E2",
  },

  categoria: {
    fontSize: 12,
    color: "#008F5A",
    marginBottom: 6,
  },

  nombre: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#222222",
  },

  descripcion: {
    fontSize: 14,
    color: "#777777",
    marginTop: 6,
  },

  precio: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#008F5A",
    marginTop: 12,
  },

  mensaje: {
    fontSize: 16,
    color: "#666666",
    textAlign: "center",
    marginTop: 12,
  },

  boton: {
    backgroundColor: "#008F5A",
    padding: 14,
    borderRadius: 10,
    marginTop: 20,
  },

  textoBoton: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  resumenCarrito: {
    backgroundColor: '#008F5A',
    padding: 15,
    borderRadius: 12,
    marginBottom: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },

  textoCarrito: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold'
  },

});
