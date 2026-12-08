import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { useCarrito } from '../context/CarritoContext';
import { useEstadoConexion } from '../../hooks/useEstadoConexion';
import {
  descartarPedidoOffline, guardarPedidoOffline, leerPedidosOffline,
  refrescarEstadosPedidosSincronizados, sincronizarPedidosOffline,
  type PedidoOffline, type PedidoSincronizado
} from '../services/PedidosOfflineService';

export function usePedidosOfflineViewModel() {
  const { items, total, carritoListo, vaciarCarrito } = useCarrito();
  const { sinConexion, comprobando } = useEstadoConexion();
  const [pendientes, setPendientes] = useState<PedidoOffline[]>([]);
  const [sincronizados, setSincronizados] = useState<PedidoSincronizado[]>([]);
  const [verificados, setVerificados] = useState<number[]>([]);
  const [revisandoEstados, setRevisandoEstados] = useState(false);
  const [avisoEstados, setAvisoEstados] = useState('');
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const trabajando = useRef(false);
  const consultandoEstados = useRef(false);

  const actualizar = useCallback(async () => {
    try {
      const datos = await leerPedidosOffline();
      setPendientes(datos.pendientes);
      setSincronizados(datos.sincronizados);
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : 'No se pudo leer el almacenamiento local.');
    } finally {
      setCargando(false);
    }
  }, []);

  const actualizarEstados = useCallback(async () => {
    if (consultandoEstados.current) return;
    consultandoEstados.current = true;
    setRevisandoEstados(true);
    try {
      const resultado = await refrescarEstadosPedidosSincronizados();
      setSincronizados(resultado.sincronizados);
      setVerificados(resultado.verificados);
      setAvisoEstados('');
    } catch (e) {
      // Si Express no responde, NO habilitar el pago usando un dato obsoleto.
      setVerificados([]);
      setAvisoEstados(e instanceof Error ? e.message : 'No se pudo verificar el estado actual.');
    } finally {
      consultandoEstados.current = false;
      setRevisandoEstados(false);
    }
  }, []);

  const sincronizar = useCallback(async (automatico = false) => {
    if (trabajando.current) return;
    trabajando.current = true;
    setOcupado(true);
    if (!automatico) setMensaje('Sincronizando pedidos...');
    try {
      const resultado = await sincronizarPedidosOffline();
      setMensaje(resultado.mensaje);
      await actualizar();
      if (resultado.enviados > 0) {
        await actualizarEstados();
        Alert.alert('Pedidos registrados',
          'El servidor generó los folios. Recuerda: todavía debes completar el pago en línea.');
      }
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : 'No se pudieron sincronizar los pedidos.');
      await actualizar();
    } finally {
      trabajando.current = false;
      setOcupado(false);
    }
  }, [actualizar, actualizarEstados]);

  useFocusEffect(useCallback(() => {
    // Cada vez que se abre la pantalla, traer la copia local y luego el
    // estado vigente del servidor, por ejemplo tras regresar de /pago.
    setCargando(true);
    setVerificados([]);
    void (async () => {
      await actualizar();
      await actualizarEstados();
    })();
  }, [actualizar, actualizarEstados]));

  useEffect(() => {
    let activo = true;
    if (!comprobando && !sinConexion && pendientes.some(p => !p.requiereRevision)) {
      // Evita setState síncrono dentro del efecto (regla react-hooks/set-state-in-effect).
      Promise.resolve().then(() => {
        if (activo) void sincronizar(true);
      });
    }
    return () => { activo = false; };
    // El botón manual sigue disponible si Express se reinicia sin cambiar Wi-Fi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comprobando, sinConexion, pendientes.length]);

  const guardar = async () => {
    if (trabajando.current) return;
    if (!carritoListo) {
      Alert.alert('Cargando carrito', 'Espera a que se recuperen tus productos.');
      return;
    }
    if (items.length === 0) {
      Alert.alert('Carrito vacío', 'Selecciona productos para guardar un pedido.');
      return;
    }
    trabajando.current = true;
    setOcupado(true);
    try {
      await guardarPedidoOffline(items);
      vaciarCarrito();
      setMensaje('Guardado solo en tu teléfono. Aún no hay folio ni pago.');
      await actualizar();
    } catch (e) {
      Alert.alert('No se pudo guardar', e instanceof Error ? e.message : 'Error inesperado.');
    } finally {
      trabajando.current = false;
      setOcupado(false);
    }
  };

  const descartar = (clave: string) => {
    Alert.alert('Descartar pedido local',
      'Eliminarás este pedido de tu teléfono. Si hubo un envío anterior incierto, consulta primero Mis pedidos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: () => {
          void (async () => {
            try { await descartarPedidoOffline(clave); await actualizar(); }
            catch (e) { Alert.alert('Error', e instanceof Error ? e.message : 'No se pudo descartar.'); }
          })();
        } }
      ]);
  };

  return {
    items, total, carritoListo, sinConexion, comprobando, pendientes,
    sincronizados, verificados, revisandoEstados, avisoEstados,
    cargando, ocupado, mensaje, actualizar, actualizarEstados, guardar,
    sincronizar, descartar
  };
}
