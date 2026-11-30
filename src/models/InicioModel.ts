export type TipoOpcion =
  | 'pedido'
  | 'saldo'
  | 'configuracion';

export interface OpcionInicio {
  id: TipoOpcion;
  titulo: string;
}

export const OPCIONES_INICIO: OpcionInicio[] = [
  {
    id: 'pedido',
    titulo: 'Iniciar pedido'
  },
  {
    id: 'saldo',
    titulo: 'Recarga de saldo'
  },
  {
    id: 'configuracion',
    titulo: 'Configuración'
  }
];