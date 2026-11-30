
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

import { useRegistroViewModel } from '../viewmodels/useRegistroViewModel';

export default function RegistroView() {

  // Conectamos la vista con su ViewModel
  const vm = useRegistroViewModel();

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
        Registro
      </Text>

      {/* Campo de nombre */}
      <TextInput
        style={styles.input}
        placeholder="Nombre"
        value={vm.nombre}
        onChangeText={vm.setNombre}
      />

      {/* Campo de apellidos */}
      <TextInput
        style={styles.input}
        placeholder="Apellidos"
        value={vm.apellidos}
        onChangeText={vm.setApellidos}
      />

      {/* Campo de correo */}
      <TextInput
        style={styles.input}
        placeholder="Correo electrónico..."
        value={vm.correo}
        onChangeText={vm.setCorreo}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      {/* Campo de contraseña */}
      <TextInput
        style={styles.input}
        placeholder="Contraseña..."
        value={vm.contrasena}
        onChangeText={vm.setContrasena}
        secureTextEntry={true}
      />

      {/* Botón de registro */}
      <Pressable
        style={styles.boton}
        onPress={vm.registrar}
      >
        <Text style={styles.textoBoton}>
          Registrarse
        </Text>
      </Pressable>

      {/* Regresar al inicio de sesión */}
      <Pressable
        onPress={() => router.replace('/')}
      >
        <Text style={styles.iniciarSesion}>
          Iniciar sesión...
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

  iniciarSesion: {
    marginTop: 10,
    fontSize: 14,
  },

});
