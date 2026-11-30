import { StyleSheet, View, Text } from 'react-native';

// 1. Definimos los tipos de datos que recibirá el componente
type TarjetaProps = {
  nombre: string;
  rol: string;
};

// 2. Pasamos las props como argumento de la función
export function TarjetaUsuario({ nombre, rol }: TarjetaProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.titulo}>{nombre}</Text>
      <Text style={styles.descripcion}>{rol}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F172A', // Fondo más oscuro (slate 900)
    padding: 20, // Aumenta el espaciado interno
    borderRadius: 16, // Bordes mucho más redondeados
    marginVertical: 10,
    borderWidth: 2, // Borde perimetral completo
    borderColor: '#b91010', // Color esmeralda / verde brillante
    shadowColor: '#000', // Sombra en la tarjeta
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5, // Sombra para Android
  },
  titulo: {
    color: '#f00e0e', // El título ahora hace juego con el borde
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  descripcion: {
    color: '#E2E8F0', // Texto descriptivo claro
    fontSize: 14,
    marginTop: 6,
  },
});