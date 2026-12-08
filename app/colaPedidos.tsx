import { router } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { PedidoCola } from "../src/services/ColaPedidosService";
import { useColaPedidosViewModel } from "../src/viewmodels/useColaPedidosViewModel";

const nombresEstado: Record<PedidoCola["estado"], string> = {
  recibido: "Recibido",
  en_preparacion: "En preparación",
  listo: "Listo para recoger",
};

const accionEstado: Record<PedidoCola["estado"], string> = {
  recibido: "Iniciar preparación",
  en_preparacion: "Marcar como listo",
  listo: "Marcar como entregado",
};

export default function ColaPedidosScreen() {
  const {
    pedidos,
    cargando,
    error,
    cargarPedidos,
    procesandoId,
    avanzarPedido,
  } = useColaPedidosViewModel();

  const confirmarAvance = (pedido: PedidoCola) => {
    Alert.alert(
      "Confirmar cambio de estado",
      `¿${accionEstado[pedido.estado]} para el pedido ${pedido.folio}?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar",
          onPress: () => {
            void avanzarPedido(pedido);
          },
        },
      ],
    );
  };

  const mostrarPedido = ({ item }: { item: PedidoCola }) => (
    <View style={styles.tarjeta}>
      <View style={styles.encabezadoPedido}>
        <Text style={styles.folio}>{item.folio}</Text>
        <Text style={styles.estado}>{nombresEstado[item.estado]}</Text>
      </View>
      <Text style={styles.detalle}>Cliente: {item.nombreCliente}</Text>
      <Text style={styles.detalle}>Fecha: {item.fechaPedido}</Text>
      {item.detalles.map((d, indice) => (
        <Text key={`${d.idProducto}-${indice}`} style={styles.producto}>
          {d.cantidad} × {d.nombre}
        </Text>
      ))}
      <Text style={styles.total}>Total: ${item.total.toFixed(2)}</Text>
      <Pressable
        style={[
          styles.botonAccion,
          procesandoId !== null && styles.botonInactivo,
        ]}
        onPress={() => confirmarAvance(item)}
        disabled={procesandoId !== null}
      >
        <Text style={styles.textoAccion}>
          {procesandoId === item.idPedido
            ? "Actualizando..."
            : accionEstado[item.estado]}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <View style={styles.contenedor}>
      <Text style={styles.titulo}>Pedidos de cafetería</Text>
      <Text style={styles.descripcion}>
        Pedidos confirmados pendientes de atención.
      </Text>
      <View style={styles.botones}>
        <Pressable
          style={styles.botonSecundario}
          onPress={() => router.replace("/home")}
        >
          <Text style={styles.textoSecundario}>Inicio</Text>
        </Pressable>
        <Pressable
          style={styles.boton}
          onPress={() => void cargarPedidos()}
          disabled={cargando}
        >
          <Text style={styles.textoBoton}>
            {cargando ? "Cargando..." : "Actualizar"}
          </Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {cargando ? <ActivityIndicator color="#008F5A" /> : null}
      <FlatList
        data={pedidos}
        keyExtractor={(p) => String(p.idPedido)}
        renderItem={mostrarPedido}
        contentContainerStyle={styles.lista}
        onRefresh={() => void cargarPedidos()}
        refreshing={cargando}
        ListEmptyComponent={
          !cargando && !error ? (
            <Text style={styles.vacio}>No hay pedidos por atender.</Text>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: "#F5F7F5",
    padding: 20,
    paddingTop: 50,
  },
  titulo: { fontSize: 25, fontWeight: "bold", color: "#173D2B" },
  descripcion: { marginTop: 8, marginBottom: 16, color: "#666666" },
  botones: { flexDirection: "row", gap: 10, marginBottom: 16 },
  boton: {
    backgroundColor: "#008F5A",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  textoBoton: { color: "white", fontWeight: "bold" },
  botonSecundario: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#008F5A",
  },
  textoSecundario: { color: "#008F5A", fontWeight: "bold" },
  error: { color: "#B00020", marginBottom: 10 },
  lista: { paddingBottom: 32, flexGrow: 1 },
  tarjeta: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8E2",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  encabezadoPedido: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  folio: { fontSize: 19, fontWeight: "bold", color: "#008F5A" },
  estado: { fontWeight: "bold", color: "#A66A00" },
  detalle: { fontSize: 14, color: "#666666", marginBottom: 4 },
  producto: { fontSize: 15, color: "#222222", marginTop: 4 },
  total: { fontSize: 17, fontWeight: "bold", color: "#173D2B", marginTop: 12 },
  botonAccion: {
    marginTop: 16,
    backgroundColor: "#173D2B",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  botonInactivo: { opacity: 0.5 },
  textoAccion: { color: "#FFFFFF", fontWeight: "bold" },
  vacio: { textAlign: "center", color: "#666666", marginTop: 35 },
});
