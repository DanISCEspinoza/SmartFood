
import React from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Image
} from 'react-native';

import { router } from 'expo-router';

import { useLoginViewModel } from '../viewmodels/useLoginViewModel';

export default function LoginView() {

  // Conectamos la vista con su ViewModel
  const vm = useLoginViewModel();

  return (
    <View style={styles.container}>

      {/* Logo del Tecnológico */}
      <Image
        source={require('../../assets/images/teclogo.png')}
        style={styles.logo}
        resizeMode="contain"
      />

      {/* Nombre de la aplicación */}
      <Text style={styles.titulo}>
        SmartFood
      </Text>

      <Text style={styles.subtitulo}>
        Login
      </Text>

      {/* Campo para correo */}
      <TextInput
        style={styles.input}
        placeholder="Correo electrónico..."
        value={vm.correo}
        onChangeText={vm.setCorreo}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      {/* Campo para contraseña */}
      <TextInput
        style={styles.input}
        placeholder="Contraseña..."
        value={vm.contrasena}
        onChangeText={vm.setContrasena}
        secureTextEntry={true}
      />

      {/* Botón para iniciar sesión */}
      <Pressable
        style={styles.boton}
        onPress={vm.login}
      >
        <Text style={styles.textoBoton}>
          Iniciar Sesión
        </Text>
      </Pressable>

      {/* Enlace hacia la pantalla de registro */}
      <Pressable
        onPress={() => router.push('/registro')}
      >
        <Text style={styles.registro}>
          Registrarse...
        </Text>
      </Pressable>

    </View>
  );
}


// Estilos originales de SmartFood
const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },

  // Dimensiones del logo del Tecnológico
  logo: {
    width: '90%',
    height: 200,
    marginBottom: 15,
  },

  titulo: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 25,
  },

  subtitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  input: {
    width: '100%',
    backgroundColor: '#D9D9D9',
    padding: 12,
    marginBottom: 10,
    borderRadius: 3,
  },

  boton: {
    backgroundColor: '#00D95F',
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 20,
    marginTop: 10,
  },

  textoBoton: {
    fontWeight: 'bold',
  },

  registro: {
    marginTop: 10,
    fontSize: 14,
  },

});