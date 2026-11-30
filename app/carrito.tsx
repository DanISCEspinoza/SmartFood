
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator
} from 'react-native';

import { router } from 'expo-router';
import { useCarrito } from '../src/context/CarritoContext';

import { usePedidoViewModel } from '../src/viewmodels/usePedidoViewModel';

export default function CarritoScreen() {

  const {
    items,
    cambiarCantidad,
    eliminarProducto,
    vaciarCarrito,
    total,
    cantidadTotal
  } = useCarrito();

  const {
    confirmando,
    confirmarPedido
    } = usePedidoViewModel();

  return (
    <View style={styles.contenedor}>

      <Pressable onPress={() => router.back()}>
        <Text style={styles.volver}>← Volver al menú</Text>
      </Pressable>

      <Text style={styles.titulo}>Mi carrito</Text>

      <Text style={styles.subtitulo}>
        {cantidadTotal} artículo(s) seleccionados
      </Text>

      <FlatList
        data={items}
        keyExtractor={item =>
          item.producto.idProducto.toString()
        }
        contentContainerStyle={styles.lista}
        ListEmptyComponent={
          <Text style={styles.vacio}>
            Tu carrito está vacío.
          </Text>
        }
        renderItem={({ item }) => (

          <View style={styles.tarjeta}>

            <Text style={styles.nombre}>
              {item.producto.nombre}
            </Text>

            <Text style={styles.precio}>
              ${item.producto.precio.toFixed(2)} c/u
            </Text>

            <View style={styles.controles}>

              <Pressable
                style={styles.botonCantidad}
                onPress={() =>
                  cambiarCantidad(item.producto.idProducto, -1)
                }
              >
                <Text style={styles.textoCantidad}>−</Text>
              </Pressable>

              <Text style={styles.cantidad}>
                {item.cantidad}
              </Text>

              <Pressable
                style={styles.botonCantidad}
                onPress={() =>
                  cambiarCantidad(item.producto.idProducto, 1)
                }
              >
                <Text style={styles.textoCantidad}>+</Text>
              </Pressable>

            </View>

            <Text style={styles.subtotal}>
              Subtotal: $
              {(item.producto.precio * item.cantidad).toFixed(2)}
            </Text>

            <Pressable
              onPress={() =>
                eliminarProducto(item.producto.idProducto)
              }
            >
              <Text style={styles.eliminar}>
                Eliminar producto
              </Text>
            </Pressable>

          </View>
        )}
      />

      <View style={styles.resumen}>

        <Text style={styles.total}>
          Total: ${total.toFixed(2)}
        </Text>

        {items.length > 0 && (

            <Pressable
                style={[
                styles.botonConfirmar,
                confirmando && styles.botonDeshabilitado
                ]}
                onPress={confirmarPedido}
                disabled={confirmando}
            >

                {confirmando ? (

                <ActivityIndicator color="#FFFFFF" />

                ) : (

                <Text style={styles.textoConfirmar}>
                    Registrar pedido
                </Text>

                )}

            </Pressable>

            )}

        {items.length > 0 && (
          <Pressable
            style={styles.vaciar}
            onPress={vaciarCarrito}
          >
            <Text style={styles.textoVaciar}>
              Vaciar carrito
            </Text>
          </Pressable>
        )}

        <Text style={styles.aviso}>
          La confirmación del pedido se implementará en HU7.
        </Text>

      </View>

    </View>
  );
}

const styles = StyleSheet.create({

  contenedor: {
    flex: 1,
    backgroundColor: '#F5F7F5',
    paddingHorizontal: 20,
    paddingTop: 45
  },

  volver: {
    color: '#008F5A',
    fontSize: 16,
    marginBottom: 18
  },

  titulo: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#173D2B'
  },

  subtitulo: {
    color: '#666666',
    marginTop: 5,
    marginBottom: 20
  },

  lista: {
    paddingBottom: 20,
    flexGrow: 1
  },

  tarjeta: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8E2'
  },

  nombre: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#222222'
  },

  precio: {
    fontSize: 15,
    color: '#666666',
    marginTop: 7
  },

  controles: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 18
  },

  botonCantidad: {
    backgroundColor: '#008F5A',
    width: 38,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center'
  },

  textoCantidad: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: 'bold'
  },

  cantidad: {
    fontSize: 18,
    fontWeight: 'bold'
  },

  subtotal: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16
  },

  eliminar: {
    color: '#C0392B',
    marginTop: 15
  },

  vacio: {
    textAlign: 'center',
    color: '#666666',
    marginTop: 60,
    fontSize: 16
  },

  resumen: {
    borderTopWidth: 1,
    borderTopColor: '#DDDDDD',
    paddingVertical: 20
  },

  total: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#008F5A',
    textAlign: 'right'
  },

  vaciar: {
    padding: 12,
    marginTop: 15,
    alignItems: 'center'
  },

  textoVaciar: {
    color: '#C0392B',
    fontWeight: 'bold'
  },

  aviso: {
    fontSize: 12,
    color: '#777777',
    textAlign: 'center',
    marginTop: 10
  },

  botonConfirmar: {
  backgroundColor: '#008F5A',
  padding: 17,
  borderRadius: 12,
  marginTop: 20,
  alignItems: 'center'
},

botonDeshabilitado: {
  opacity: 0.6
},

textoConfirmar: {
  color: '#FFFFFF',
  fontSize: 17,
  fontWeight: 'bold'
},

});