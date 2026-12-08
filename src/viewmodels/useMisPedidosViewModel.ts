import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  consultarMisPedidosConCache,
  leerMisPedidosCache,
  type MiPedido,
  type ResultadoPedidos
} from '../services/MisPedidosService';

export function useMisPedidosViewModel() {
  const [pedidos, setPedidos] = useState<MiPedido[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [origen, setOrigen] = useState<ResultadoPedidos['origen'] | null>(null);
  const [fechaConsulta, setFechaConsulta] = useState<string | null>(null);

  const aplicar = useCallback((resultado: ResultadoPedidos) => {
    setPedidos(resultado.pedidos);
    setOrigen(resultado.origen);
    setFechaConsulta(resultado.fechaConsulta);
  }, []);

  const actualizar = useCallback(async () => {
    setCargando(true);
    setError(null);

    // Primero pintar el último estado conocido. Luego consultar servidor.
    // Al pasar de una cuenta a otra, evitamos conservar datos de la anterior.
    const copiaLocal = await leerMisPedidosCache();
    if (copiaLocal) {
      aplicar(copiaLocal);
    } else {
      setPedidos([]);
      setOrigen(null);
      setFechaConsulta(null);
    }

    try {
      aplicar(await consultarMisPedidosConCache());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No fue posible cargar los pedidos.');
      // Ante fallo de autenticación no conservar datos privados en pantalla.
      if (e instanceof Error && /sesión|inicia sesión/i.test(e.message)) {
        setPedidos([]);
        setOrigen(null);
        setFechaConsulta(null);
      }
    } finally {
      setCargando(false);
    }
  }, [aplicar]);

  useFocusEffect(useCallback(() => {
    void actualizar();
  }, [actualizar]));

  return { pedidos, cargando, error, origen, fechaConsulta, actualizar };
}
