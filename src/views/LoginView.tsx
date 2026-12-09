import React from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Image,
} from 'react-native';
import { router } from 'expo-router';

import { useLoginViewModel } from '../viewmodels/useLoginViewModel';

export default function LoginView() {
  const vm = useLoginViewModel();

  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/images/teclogo.png')}
        style={styles.logo}
        resizeMode="contain"
      />

      <Text style={styles.titulo}>SmartFood</Text>
      <Text style={styles.subtitulo}>Login</Text>

      <TextInput
        style={styles.input}
        placeholder="Correo electrónico..."
        value={vm.correo}
        onChangeText={vm.setCorreo}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        editable={!vm.cargando}
      />

      <TextInput
        style={styles.input}
        placeholder="Contraseña..."
        value={vm.contrasena}
        onChangeText={vm.setContrasena}
        secureTextEntry
        editable={!vm.cargando}
      />

      {vm.biometriaDisponible && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: vm.activarHuella }}
          style={styles.opcionHuella}
          disabled={vm.cargando}
          onPress={() => vm.setActivarHuella(!vm.activarHuella)}
        >
          <Text style={styles.textoOpcionHuella}>
            {vm.activarHuella ? '☑' : '☐'} Activar acceso con huella en este dispositivo
          </Text>
        </Pressable>
      )}

      <Pressable
        style={[styles.boton, vm.cargando && styles.deshabilitado]}
        onPress={vm.login}
        disabled={vm.cargando}
      >
        <Text style={styles.textoBoton}>
          {vm.cargando ? 'Verificando...' : 'Iniciar Sesión'}
        </Text>
      </Pressable>

      {vm.huellaConfigurada && (
        <Pressable
          style={[styles.botonHuella, vm.cargando && styles.deshabilitado]}
          onPress={vm.loginConHuella}
          disabled={vm.cargando}
        >
          <Text style={styles.textoBotonHuella}>Ingresar con huella</Text>
        </Pressable>
      )}

      {vm.biometriaDisponible && (
        <Text style={styles.ayudaHuella}>
          La huella desbloquea una sesión vigente. Si cierras sesión o vence el acceso,
          necesitarás tu contraseña de nuevo.
        </Text>
      )}

      <Pressable
        onPress={() => router.push('/registro')}
        disabled={vm.cargando}
      >
        <Text style={styles.registro}>Registrarse...</Text>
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
    padding: 25,
  },
  logo: {
    width: '90%',
    height: 170,
    marginBottom: 10,
  },
  titulo: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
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
  opcionHuella: {
    marginTop: 4,
    paddingVertical: 9,
    alignItems: 'center',
    width: '100%',
  },
  textoOpcionHuella: {
    color: '#214F3D',
    fontSize: 14,
    textAlign: 'center',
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
  botonHuella: {
    backgroundColor: '#174F3A',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 20,
    marginTop: 13,
  },
  textoBotonHuella: {
    color: 'white',
    fontWeight: 'bold',
  },
  deshabilitado: {
    opacity: 0.55,
  },
  ayudaHuella: {
    fontSize: 12,
    textAlign: 'center',
    color: '#5B5B5B',
    marginTop: 12,
    lineHeight: 16,
  },
  registro: {
    marginTop: 18,
    fontSize: 14,
  },
});
