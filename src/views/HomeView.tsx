
import React from 'react';

import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Image,
} from 'react-native';

import { useHomeViewModel } from '../viewmodels/useHomeViewModel';

export default function HomeView() {

  const vm = useHomeViewModel();

  return (
    <View style={styles.container}>

      {/* Logo del Tecnológico */}
      <Image
        source={require('../../assets/images/teclogo.png')}
        style={styles.logo}
        resizeMode="contain"
      />

      {/* Mensaje de bienvenida */}
      <Text style={styles.bienvenido}>
        Bienvenido
      </Text>

      <Text style={styles.usuario}>
        {vm.nombreUsuario}
      </Text>

      {/* Botón para iniciar pedido */}
      <Pressable
        style={[styles.boton, styles.botonPedido]}
        onPress={() => vm.seleccionarOpcion('pedido')}
      >
        <Text style={styles.textoBoton}>
          Iniciar pedido
        </Text>
      </Pressable>

      {/* Botón para recargar saldo */}
      <Pressable
        style={[styles.boton, styles.botonSaldo]}
        onPress={() => vm.seleccionarOpcion('saldo')}
      >
        <Text style={styles.textoBoton}>
          Recarga de saldo
        </Text>
      </Pressable>

      {/* Botón para configuración */}
      <Pressable
        style={[styles.boton, styles.botonConfiguracion]}
        onPress={() => vm.seleccionarOpcion('configuracion')}
      >
        <Text style={styles.textoBoton}>
          Configuración
        </Text>
      </Pressable>

      {/* Cerrar sesión */}
      <Pressable onPress={vm.logout}>
        <Text style={styles.cerrarSesion}>
          Cerrar sesión
        </Text>
      </Pressable>

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },

  logo: {
    width: '90%',
    height: 200,
    marginBottom: 20,
  },

  bienvenido: {
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 10,
  },

  usuario: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 30,
  },

  boton: {
    width: '75%',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
  },

  botonPedido: {
    backgroundColor: '#00E63C',
  },

  botonSaldo: {
    backgroundColor: '#FF9418',
  },

  botonConfiguracion: {
    backgroundColor: '#304BD9',
  },

  textoBoton: {
    fontWeight: 'bold',
    fontSize: 17,
    color: 'black',
  },

  cerrarSesion: {
    marginTop: 8,
    fontSize: 16,
  },
});
