export interface DetallePedido {
  idProducto: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface PedidoRegistrado {
  idPedido: number;
  folio: string;
  estado: string;
  total: number;
  detalles: DetallePedido[];
}