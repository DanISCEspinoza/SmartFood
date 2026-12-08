const express = require('express');
const db = require('./db');
const bcrypt = require('bcryptjs');

require('dotenv').config();

const jwt = require('jsonwebtoken');

const { Buffer } = require('node:buffer');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const { createHash } = require('node:crypto');

if (!process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET no está configurada correctamente.');
}

// Permite recibir información JSON
app.use(express.json());

// Ruta principal
app.get('/', (req, res) => {
  res.json({
    mensaje: '¡Servidor de SmartFood funcionando!'
  });
});

// Ruta para comprobar la conexión con MySQL
app.get('/prueba-db', async (req, res) => {
  try {

    // Ejecutamos una consulta sencilla
    const [resultado] = await db.query(
      'SELECT DATABASE() AS baseDatos, 1 AS conexion'
    );

    // Respondemos si todo salió correctamente
    res.json({
      mensaje: 'Conexión exitosa con MySQL',
      baseDatos: resultado[0].baseDatos,
      conectado: resultado[0].conexion === 1
    });

  } catch (error) {

    console.error('Error de MySQL:', error.message);

    res.status(500).json({
      mensaje: 'No se pudo conectar con MySQL'
    });
  }
});


 // Ruta para registrar usuarios
app.post('/usuarios', async (req, res) => {
  try {

    // Recibimos los datos enviados por el cliente
    const { nombre, apellido, correo, contrasena } = req.body ?? {};

    // Validamos que los datos sean cadenas de texto
    if ([nombre, apellido, correo, contrasena].some(
      dato => typeof dato !== 'string' || !dato.trim()
    )) {
      return res.status(400).json({
        mensaje: 'Todos los campos son obligatorios.'
      });
    }

    // Limpiamos los espacios y normalizamos el correo
    const nombreLimpio = nombre.trim();
    const apellidoLimpio = apellido.trim();
    const correoLimpio = correo.trim().toLowerCase();

    // Verificamos los límites de nuestra tabla
    if (
      nombreLimpio.length > 80 ||
      apellidoLimpio.length > 50 ||
      correoLimpio.length > 150
    ) {
      return res.status(400).json({
        mensaje: 'Uno de los campos supera la longitud permitida.'
      });
    }

    // Validación básica de correo electrónico
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      return res.status(400).json({
        mensaje: 'El correo electrónico no es válido.'
      });
    }

    // Validamos la longitud de la contraseña
    if (
      contrasena.length < 8 ||
      Buffer.byteLength(contrasena, 'utf8') > 72
    ) {
      return res.status(400).json({
        mensaje: 'La contraseña debe tener al menos 8 caracteres y no superar 72 bytes.'
      });
    }

    // Generamos un hash seguro de la contraseña
    const passwordHash = await bcrypt.hash(contrasena, 12);

    // Guardamos al usuario en MySQL
    const [resultado] = await db.execute(
      `INSERT INTO usuarios
       (nombre, apellido, correo, password_hash)
       VALUES (?, ?, ?, ?)`,
      [nombreLimpio, apellidoLimpio, correoLimpio, passwordHash]
    );

    // Respondemos que el registro fue exitoso
    return res.status(201).json({
      mensaje: 'Usuario registrado correctamente.',
      usuario: {
        idUsuario: resultado.insertId,
        nombre: nombreLimpio,
        apellido: apellidoLimpio,
        correo: correoLimpio,
        rol: 'cliente'
      }
    });

  } catch (error) {

    // Comprobamos si el correo ya está registrado
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensaje: 'Ya existe una cuenta con ese correo.'
      });
    }

    console.error('Error al registrar usuario:', error);

    return res.status(500).json({
      mensaje: 'Ocurrió un error al registrar al usuario.'
    });
  }
});


 // Ruta para iniciar sesión
app.post('/login', async (req, res) => {
  try {

    // Recibimos el correo y la contraseña
    const { correo, contrasena } = req.body ?? {};

    // Verificamos que los campos sean válidos
    if (
      typeof correo !== 'string' ||
      typeof contrasena !== 'string' ||
      !correo.trim() ||
      !contrasena.trim()
    ) {
      return res.status(400).json({
        mensaje: 'Correo y contraseña son obligatorios.'
      });
    }

    // Normalizamos el correo
    const correoLimpio = correo.trim().toLowerCase();

    // Buscamos al usuario en MySQL
    const [usuarios] = await db.execute(
      `SELECT idUsuario, nombre, apellido, correo,
              password_hash, rol, activo
       FROM usuarios
       WHERE correo = ?
       LIMIT 1`,
      [correoLimpio]
    );

    // Obtenemos el usuario encontrado
    const usuario = usuarios[0];

    // Comprobamos que exista y esté activo
    if (!usuario || Number(usuario.activo) !== 1) {
      return res.status(401).json({
        mensaje: 'Correo o contraseña incorrectos.'
      });
    }

    // Comparamos la contraseña con el hash guardado
    const contrasenaCorrecta = await bcrypt.compare(
      contrasena,
      usuario.password_hash
    );

    // Verificamos el resultado de la comparación
    if (!contrasenaCorrecta) {
      return res.status(401).json({
        mensaje: 'Correo o contraseña incorrectos.'
      });
    }

    // Creamos un token para el usuario autenticado
    const token = jwt.sign(
      {},
      process.env.JWT_SECRET,
      {
        algorithm: 'HS256',
        subject: String(usuario.idUsuario),
        expiresIn: '2h',
        issuer: 'smartfood-api',
        audience: 'smartfood-app'
      }
    );

    // Enviamos el usuario y el token a la aplicación
    return res.status(200).json({
      mensaje: 'Credenciales correctas.',
      usuario: {
        idUsuario: usuario.idUsuario,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        correo: usuario.correo,
        rol: usuario.rol
      },
      token: token
    });

  } catch (error) {

    console.error('Error al iniciar sesión:', error);

    return res.status(500).json({
      mensaje: 'Error interno del servidor.'
    });
  }
});

function autenticar(req, res, next) {

  // Buscamos el token enviado por la aplicación
  const autorizacion = req.headers.authorization;

  if (!autorizacion ||
      !autorizacion.startsWith('Bearer ')) {

    return res.status(401).json({
      mensaje: 'Debes iniciar sesión.'
    });
  }

  const token = autorizacion.substring(7);

  try {

    // Verificamos la firma y la vigencia del token
    const datos = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ['HS256'],
        issuer: 'smartfood-api',
        audience: 'smartfood-app'
      }
    );

    // Recuperamos el identificador del usuario
    const idUsuario = Number(datos.sub);

    if (!Number.isSafeInteger(idUsuario) || idUsuario <= 0) {
      return res.status(401).json({
        mensaje: 'Token inválido.'
      });
    }

    req.idUsuario = idUsuario;

    // Permitimos continuar con la petición
    next();

  } catch (error) {

    return res.status(401).json({
      mensaje: 'Sesión inválida o expirada.'
    });
  }
}

app.get('/me', autenticar, async (req, res) => {

  try {

    // Consultamos al usuario de la sesión
    const [usuarios] = await db.execute(
      `SELECT idUsuario, nombre, apellido, correo, rol
       FROM usuarios
       WHERE idUsuario = ? AND activo = 1
       LIMIT 1`,
      [req.idUsuario]
    );

    const usuario = usuarios[0];

    // Comprobamos que el usuario todavía exista y esté activo
    if (!usuario) {
      return res.status(401).json({
        mensaje: 'La cuenta ya no está disponible.'
      });
    }

    // Devolvemos sus datos públicos
    return res.status(200).json({
      usuario
    });

  } catch (error) {

    console.error('Error al consultar la sesión:', error);

    return res.status(500).json({
      mensaje: 'Error al comprobar la sesión.'
    });
  }
});

 // Ruta para obtener los productos disponibles
app.get('/productos', async (req, res) => {

  try {

    // Consultamos los productos y sus categorías
    const [productos] = await db.query(
      `SELECT
          p.idProducto,
          p.idCategoria,
          p.nombre,
          p.descripcion,
          p.precio,
          p.disponible,
          p.imagenUrl,
          c.nombre AS categoria
       FROM productos p
       INNER JOIN categorias c
         ON p.idCategoria = c.idCategoria
       WHERE p.disponible = 1
         AND c.activo = 1
       ORDER BY c.nombre, p.nombre`
    );

    // Preparamos los productos para React Native
    const catalogo = productos.map(producto => ({
      ...producto,
      precio: Number(producto.precio),
      disponible: Boolean(producto.disponible)
    }));

    // Devolvemos el catálogo en formato JSON
    return res.status(200).json({
      mensaje: 'Productos obtenidos correctamente.',
      productos: catalogo
    });

  } catch (error) {

    console.error(
      'Error al consultar productos:',
      error
    );

    return res.status(500).json({
      mensaje: 'No fue posible obtener los productos.'
    });
  }
});

/*
  HU7 - Registrar un pedido
  El servidor valida los artículos, calcula el total
  y guarda el pedido mediante una transacción.
*/

// Función auxiliar para identificar errores de validación
function errorPedido(mensaje, estado = 400) {
  const error = new Error(mensaje);
  error.estadoHTTP = estado;
  return error;
}

async function buscarPedidoRepetido(idUsuario, clave, hash) {

  // Buscamos un pedido anterior con la misma clave
  const [filas] = await db.execute(
    `SELECT idPedido, folio, estado, total, hashSolicitud
     FROM pedidos
     WHERE idUsuario = ? AND claveSolicitud = ?
     LIMIT 1`,
    [idUsuario, clave]
  );

  const pedido = filas[0];

  // Si no existe, es una solicitud nueva
  if (!pedido) return null;

  // La misma clave no puede representar pedidos diferentes
  if (pedido.hashSolicitud !== hash) {
    return {
      estado: 422,
      respuesta: {
        mensaje: 'La clave ya fue utilizada para otro pedido.'
      }
    };
  }

  // Recuperamos los artículos del pedido original
  const [detalles] = await db.execute(
    `SELECT d.idProducto, p.nombre,
            d.cantidad, d.precioUnitario
     FROM detallePedido d
     LEFT JOIN productos p
       ON d.idProducto = p.idProducto
     WHERE d.idPedido = ?
     ORDER BY d.idProducto`,
    [pedido.idPedido]
  );

  return {
    estado: 200,
    respuesta: {
      mensaje: 'Pedido recuperado sin duplicarlo.',
      pedido: {
        idPedido: pedido.idPedido,
        folio: pedido.folio,
        estado: pedido.estado,
        total: Number(pedido.total),
        detalles: detalles.map(d => ({
          idProducto: d.idProducto,
          nombre: d.nombre,
          cantidad: d.cantidad,
          precioUnitario: Number(d.precioUnitario),
          subtotal: Number(
            (Number(d.precioUnitario) * d.cantidad).toFixed(2)
          )
        }))
      }
    }
  };
}

app.post('/pedidos', autenticar, async (req, res) => {

  const productosSolicitados = req.body?.productos;

    // Recibimos la clave que identifica este intento de pedido
  const claveSolicitud = req.get('Idempotency-Key') ?? null;

  // Validamos la clave cuando el cliente la proporciona
  if (
    claveSolicitud !== null &&
    !/^[A-Za-z0-9_-]{8,64}$/.test(claveSolicitud)
  ) {
    return res.status(400).json({
      mensaje: 'La clave de solicitud no es válida.'
    });
  }

  // Comprobamos que el carrito no esté vacío
  if (
    !Array.isArray(productosSolicitados) ||
    productosSolicitados.length === 0 ||
    productosSolicitados.length > 30
  ) {
    return res.status(400).json({
      mensaje: 'El pedido debe contener entre 1 y 30 productos.'
    });
  }

  // Verificamos identificadores y cantidades
  const ids = new Set();

  for (const item of productosSolicitados) {

    if (
      !item ||
      !Number.isSafeInteger(item.idProducto) ||
      item.idProducto <= 0 ||
      !Number.isSafeInteger(item.cantidad) ||
      item.cantidad < 1 ||
      item.cantidad > 20
    ) {
      return res.status(400).json({
        mensaje: 'Los productos o cantidades no son válidos.'
      });
    }

    // Evitamos el mismo producto repetido
    if (ids.has(item.idProducto)) {
      return res.status(400).json({
        mensaje: 'Hay productos duplicados en el pedido.'
      });
    }

    ids.add(item.idProducto);

  }

  // Normalizamos el pedido para generar siempre
  // el mismo hash cuando los productos son iguales
  const solicitudNormalizada = [...productosSolicitados]
    .map(item => ({
      idProducto: item.idProducto,
      cantidad: item.cantidad
    }))
    .sort((a, b) => a.idProducto - b.idProducto);

  // Calculamos SHA-256 cuando existe clave de solicitud
  const hashSolicitud = claveSolicitud
    ? createHash('sha256')
        .update(JSON.stringify({
          productos: solicitudNormalizada
        }))
        .digest('hex')
    : null;

  let conexion;

  try {

     // Antes de registrar, comprobamos si es un reintento
    if (claveSolicitud) {

      const repetido = await buscarPedidoRepetido(
        req.idUsuario,
        claveSolicitud,
        hashSolicitud
      );

      if (repetido) {
        return res.status(repetido.estado).json(
          repetido.respuesta
        );
      }
    }

    // Obtenemos una conexión del pool
    conexion = await db.getConnection();

    // Iniciamos la transacción
    await conexion.beginTransaction();

    // Verificamos que la cuenta siga activa
    const [usuarios] = await conexion.execute(
      `SELECT idUsuario
       FROM usuarios
       WHERE idUsuario = ? AND activo = 1
       LIMIT 1`,
      [req.idUsuario]
    );

    if (usuarios.length === 0) {
      throw errorPedido('La cuenta no está disponible.', 401);
    }

    let totalCentavos = 0;
    const detalles = [];

    // Ordenamos los productos por identificador
    const articulos = [...productosSolicitados]
      .sort((a, b) => a.idProducto - b.idProducto);

    // Revisamos cada producto en MySQL
    for (const item of articulos) {

      const [filas] = await conexion.execute(
        `SELECT
            p.idProducto,
            p.nombre,
            p.precio,
            p.disponible,
            c.activo AS categoriaActiva
         FROM productos p
         INNER JOIN categorias c
           ON p.idCategoria = c.idCategoria
         WHERE p.idProducto = ?
         LIMIT 1
         FOR UPDATE`,
        [item.idProducto]
      );

      const producto = filas[0];

      // Comprobamos disponibilidad
      if (
        !producto ||
        Number(producto.disponible) !== 1 ||
        Number(producto.categoriaActiva) !== 1
      ) {
        throw errorPedido(
          `El producto ${item.idProducto} no está disponible.`,
          409
        );
      }

      // Convertimos el precio DECIMAL a centavos
      const [pesos, centavos = '0'] =
        String(producto.precio).split('.');

      const precioCentavos =
        Number(pesos) * 100 +
        Number(centavos.padEnd(2, '0'));

      const subtotalCentavos =
        precioCentavos * item.cantidad;

      totalCentavos += subtotalCentavos;

      // Guardamos el detalle validado
      detalles.push({
        idProducto: item.idProducto,
        nombre: producto.nombre,
        cantidad: item.cantidad,
        precioUnitario: precioCentavos / 100,
        subtotal: subtotalCentavos / 100
      });
    }

    // Verificamos el límite del campo DECIMAL(10,2)
    if (
      !Number.isSafeInteger(totalCentavos) ||
      totalCentavos > 9999999999
    ) {
      throw errorPedido('El total del pedido supera el límite permitido.');
    }

    const total = (totalCentavos / 100).toFixed(2);

    // Registramos el pedido principal
    const [resultado] = await conexion.execute(
      `INSERT INTO pedidos
      (idUsuario, total, claveSolicitud, hashSolicitud)
      VALUES (?, ?, ?, ?)`,
      [
        req.idUsuario,
        total,
        claveSolicitud,
        hashSolicitud
      ]
    );

    const idPedido = resultado.insertId;

    // Generamos un folio único utilizando el ID
    const folio = `SF-${String(idPedido).padStart(6, '0')}`;

    await conexion.execute(
      `UPDATE pedidos
       SET folio = ?
       WHERE idPedido = ?`,
      [folio, idPedido]
    );

    // Guardamos los productos del pedido
    for (const detalle of detalles) {

      await conexion.execute(
        `INSERT INTO detallePedido
         (idPedido, idProducto, cantidad, precioUnitario)
         VALUES (?, ?, ?, ?)`,
        [
          idPedido,
          detalle.idProducto,
          detalle.cantidad,
          detalle.precioUnitario.toFixed(2)
        ]
      );
    }

      // Registramos el estado inicial del pedido
    await conexion.execute(
      `INSERT INTO historialEstadosPedido
       (idPedido, estadoAnterior, estadoNuevo, observacion)
       VALUES (?, NULL, ?, ?)`,
      [
        idPedido,
        'pendiente_pago',
        'Registro inicial del pedido'
      ]
    );

    // Confirmamos todos los cambios
    await conexion.commit();

    return res.status(201).json({
      mensaje: 'Pedido registrado correctamente.',
      pedido: {
        idPedido,
        folio,
        estado: 'pendiente_pago',
        total: Number(total),
        detalles
      }
    });

  } catch (error) {

    // Si hubo un problema, deshacemos la transacción
    if (conexion) {
      try {
        await conexion.rollback();
      } catch (errorRollback) {
        console.error('Error al revertir:', errorRollback);
      }
    }

    // Otro intento pudo registrar la misma clave primero
    if (error.code === 'ER_DUP_ENTRY' && claveSolicitud) {

      // Liberamos la conexión después del rollback
      if (conexion) {
        conexion.release();
        conexion = null;
      }

      try {
        const repetido = await buscarPedidoRepetido(
          req.idUsuario,
          claveSolicitud,
          hashSolicitud
        );

        if (repetido) {
          return res.status(repetido.estado).json(
            repetido.respuesta
          );
        }
      } catch (errorConsulta) {
        console.error('Error al recuperar pedido:', errorConsulta);
        return res.status(500).json({
          mensaje: 'No se pudo recuperar el pedido.'
        });
      }

      return res.status(409).json({
        mensaje: 'Pedido en proceso. Reintenta con la misma clave.'
      });
    }

    // Permitimos reintentos ante bloqueos transaccionales
    if (
      error.code === 'ER_LOCK_DEADLOCK' ||
      error.code === 'ER_LOCK_WAIT_TIMEOUT'
    ) {
      return res.status(409).json({
        mensaje: 'Operación temporalmente ocupada. Reintenta con la misma clave.'
      });
    }


    if (error.estadoHTTP) {
      return res.status(error.estadoHTTP).json({
        mensaje: error.message
      });
    }

    console.error('Error al registrar pedido:', error);

    return res.status(500).json({
      mensaje: 'No fue posible registrar el pedido.'
    });

  } finally {

    // Devolvemos la conexión al pool
    if (conexion) {
      conexion.release();
    }
  }
});

// HU8 - Pago simulado académico. Pegar ANTES de app.listen(...) en backend/server.js.
// Reutiliza: db, autenticar y errorPedido, ya definidos en server.js.
app.post('/pedidos/:id/pagos', autenticar, async (req, res) => {
  const idPedido = Number(req.params.id);
  const { metodoPago, resultadoDemo } = req.body ?? {};
  const clavePago = req.get('Idempotency-Key');

  if (!Number.isSafeInteger(idPedido) || idPedido <= 0) {
    return res.status(400).json({ mensaje: 'Identificador de pedido inválido.' });
  }
  if (!['tarjeta', 'saldo'].includes(metodoPago)) {
    return res.status(400).json({ mensaje: 'Método de pago inválido.' });
  }
  if (metodoPago === 'tarjeta' && !['aprobado', 'rechazado'].includes(resultadoDemo)) {
    return res.status(400).json({ mensaje: 'Elige un resultado de demostración válido.' });
  }
  if (metodoPago === 'saldo' && resultadoDemo !== undefined) {
    return res.status(400).json({ mensaje: 'El pago con saldo no acepta resultadoDemo.' });
  }
  if (!clavePago || !/^[A-Za-z0-9_-]{8,64}$/.test(clavePago)) {
    return res.status(400).json({ mensaje: 'Idempotency-Key de pago no válida.' });
  }

  let conexion;
  try {
    conexion = await db.getConnection();
    await conexion.beginTransaction();

    // Bloqueamos el pedido para serializar intentos concurrentes de pago.
    const [pedidos] = await conexion.execute(
      `SELECT idPedido, idUsuario, total, estado
       FROM pedidos WHERE idPedido = ? FOR UPDATE`,
      [idPedido]
    );
    const pedido = pedidos[0];
    if (!pedido || Number(pedido.idUsuario) !== req.idUsuario) {
      throw errorPedido('Pedido no encontrado.', 404);
    }

    const [usuarios] = await conexion.execute(
      'SELECT activo FROM usuarios WHERE idUsuario = ? LIMIT 1',
      [req.idUsuario]
    );
    if (!usuarios.length || Number(usuarios[0].activo) !== 1) {
      throw errorPedido('Tu cuenta ya no está disponible.', 401);
    }

    // Un reintento conserva su resultado incluso si el pedido ya avanzó de estado.
    const [pagosPrevios] = await conexion.execute(
      `SELECT idPago, idPedido, metodoPago, monto, estadoPago
       FROM pagos WHERE claveIdempotencia = ? LIMIT 1 FOR UPDATE`,
      [clavePago]
    );
    const previo = pagosPrevios[0];
    if (previo) {
      const resultadoDiferente = metodoPago === 'tarjeta' &&
        (previo.estadoPago === 'confirmado') !== (resultadoDemo === 'aprobado');
      if (Number(previo.idPedido) !== idPedido ||
          previo.metodoPago !== metodoPago || resultadoDiferente) {
        throw errorPedido('La clave de pago ya fue usada para otra operación.', 422);
      }
      await conexion.commit();
      return res.status(200).json({
        mensaje: 'Resultado del pago recuperado sin duplicarlo.',
        pago: {
          idPago: previo.idPago,
          idPedido,
          metodoPago: previo.metodoPago,
          monto: Number(previo.monto),
          estadoPago: previo.estadoPago
        },
        estadoPedido: pedido.estado
      });
    }

    if (pedido.estado !== 'pendiente_pago') {
      throw errorPedido('Este pedido ya no admite un pago nuevo.', 409);
    }
    const monto = Number(pedido.total);
    if (!Number.isFinite(monto) || monto <= 0) {
      throw errorPedido('El total del pedido es inválido.', 409);
    }

    let aprobado;
    if (metodoPago === 'tarjeta') {
      // SOLO DEMOSTRACIÓN: NO conecta bancos ni procesa tarjetas reales.
      aprobado = resultadoDemo === 'aprobado';
    } else {
      // Saldo de prueba: el servidor determina la aprobación, no el celular.
      const [cuentas] = await conexion.execute(
        `SELECT saldoDisponible FROM cuentasSaldo
         WHERE idUsuario = ? FOR UPDATE`,
        [req.idUsuario]
      );
      const centavosSaldo = cuentas.length
        ? Math.round(Number(cuentas[0].saldoDisponible) * 100) : 0;
      aprobado = centavosSaldo >= Math.round(monto * 100);
    }

    const estadoPago = aprobado ? 'confirmado' : 'rechazado';
    const [resultado] = await conexion.execute(
      `INSERT INTO pagos
       (idPedido, metodoPago, monto, estadoPago, claveIdempotencia, fechaConfirmacion)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [idPedido, metodoPago, monto.toFixed(2), estadoPago, clavePago,
        aprobado ? new Date() : null]
    );
    const idPago = resultado.insertId;

    if (aprobado) {
      if (metodoPago === 'saldo') {
        const [descuento] = await conexion.execute(
          `UPDATE cuentasSaldo
           SET saldoDisponible = saldoDisponible - ?
           WHERE idUsuario = ? AND saldoDisponible >= ?`,
          [monto.toFixed(2), req.idUsuario, monto.toFixed(2)]
        );
        if (descuento.affectedRows !== 1) {
          throw errorPedido('Saldo insuficiente. Vuelve a intentarlo.', 409);
        }
        const claveMovimiento = createHash('sha256')
          .update(`cargo_pedido:${clavePago}`).digest('hex');
        await conexion.execute(
          `INSERT INTO movimientosSaldo
           (idUsuario, idPago, tipoMovimiento, monto, claveOperacion)
           VALUES (?, ?, 'cargo_pedido', ?, ?)`,
          [req.idUsuario, idPago, monto.toFixed(2), claveMovimiento]
        );
      }

      await conexion.execute(
        `UPDATE pedidos SET estado = 'recibido'
         WHERE idPedido = ? AND estado = 'pendiente_pago'`,
        [idPedido]
      );
      await conexion.execute(
        `INSERT INTO historialEstadosPedido
         (idPedido, estadoAnterior, estadoNuevo, observacion)
         VALUES (?, 'pendiente_pago', 'recibido', ?)`,
        [idPedido, metodoPago === 'tarjeta'
          ? 'Pago de tarjeta de demostración aprobado'
          : 'Pago de saldo de prueba confirmado']
      );
    }

    await conexion.commit();
    return res.status(201).json({
      mensaje: aprobado
        ? 'Pago de demostración confirmado. Pedido recibido.'
        : 'Pago de demostración rechazado. El pedido sigue pendiente de pago.',
      pago: { idPago, idPedido, metodoPago, monto, estadoPago },
      estadoPedido: aprobado ? 'recibido' : 'pendiente_pago'
    });
  } catch (error) {
    if (conexion) {
      try { await conexion.rollback(); }
      catch (e) { console.error('Error al revertir pago:', e); }
    }
    if (error.estadoHTTP) {
      return res.status(error.estadoHTTP).json({ mensaje: error.message });
    }
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensaje: 'Esa clave de pago ya está en uso. Reintenta la misma operación.'
      });
    }
    if (error.code === 'ER_LOCK_DEADLOCK' ||
        error.code === 'ER_LOCK_WAIT_TIMEOUT') {
      return res.status(409).json({
        mensaje: 'Pago ocupado temporalmente. Reintenta con la misma clave.'
      });
    }
    console.error('Error al procesar el pago de demostración:', error);
    return res.status(500).json({ mensaje: 'No fue posible procesar el pago.' });
  } finally {
    if (conexion) conexion.release();
  }
});

// HU9 - Cola de pedidos para personal de cafetería.
// COPIAR dentro de backend/server.js, antes de app.listen(...).
// Reutiliza las constantes `app`, `db` y la función `autenticar` ya existentes.
// No ejecutar este archivo por separado.

app.get('/pedidos/cola', autenticar, async (req, res) => {
  try {
    // Consultamos el rol ACTUAL en MySQL, no un rol que venga en el teléfono.
    const [usuarios] = await db.execute(
      `SELECT rol, activo FROM usuarios WHERE idUsuario = ? LIMIT 1`,
      [req.idUsuario]
    );

    const usuario = usuarios[0];
    if (!usuario || Number(usuario.activo) !== 1) {
      return res.status(401).json({ mensaje: 'La cuenta no está disponible.' });
    }
    if (!['empleado', 'administrador'].includes(usuario.rol)) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para consultar la cola de pedidos.'
      });
    }

    // Los pedidos 'pendiente_pago' no deben llegar a la cafetería.
    // Limitamos la respuesta a 50 pedidos activos más antiguos.
    const [filas] = await db.execute(
      `SELECT p.idPedido, p.idUsuario, p.folio, p.estado, p.total,
              DATE_FORMAT(p.fechaPedido, '%Y-%m-%d %H:%i:%s') AS fechaPedido,
              u.nombre AS nombreCliente, u.apellido AS apellidoCliente
       FROM pedidos p
       INNER JOIN usuarios u ON u.idUsuario = p.idUsuario
       WHERE p.estado IN ('recibido', 'en_preparacion', 'listo')
       ORDER BY p.fechaPedido ASC, p.idPedido ASC
       LIMIT 50`
    );

    if (filas.length === 0) {
      return res.status(200).json({
        mensaje: 'No hay pedidos por atender.',
        pedidos: []
      });
    }

    // Consultamos los detalles de esos pedidos en una sola consulta.
    const ids = filas.map(fila => fila.idPedido);
    const marcadores = ids.map(() => '?').join(',');
    const [detalles] = await db.execute(
      `SELECT d.idPedido, d.idProducto,
              COALESCE(pr.nombre, 'Producto sin nombre') AS nombre,
              d.cantidad, d.precioUnitario
       FROM detallePedido d
       LEFT JOIN productos pr ON pr.idProducto = d.idProducto
       WHERE d.idPedido IN (${marcadores})
       ORDER BY d.idPedido ASC, d.idDetalle ASC`,
      ids
    );

    const detallesPorPedido = new Map();
    for (const d of detalles) {
      const actual = detallesPorPedido.get(d.idPedido) ?? [];
      const precio = Number(d.precioUnitario);
      actual.push({
        idProducto: d.idProducto,
        nombre: d.nombre,
        cantidad: d.cantidad,
        precioUnitario: precio,
        subtotal: Math.round(precio * d.cantidad * 100) / 100
      });
      detallesPorPedido.set(d.idPedido, actual);
    }

    const pedidos = filas.map(p => ({
      idPedido: p.idPedido,
      folio: p.folio,
      estado: p.estado,
      total: Number(p.total),
      fechaPedido: p.fechaPedido,
      nombreCliente: `${p.nombreCliente} ${p.apellidoCliente}`.trim(),
      detalles: detallesPorPedido.get(p.idPedido) ?? []
    }));

    return res.status(200).json({
      mensaje: 'Cola consultada correctamente.',
      pedidos
    });
  } catch (error) {
    console.error('Error al consultar cola de pedidos:', error);
    return res.status(500).json({
      mensaje: 'No fue posible consultar los pedidos de cafetería.'
    });
  }
});

// HU10: actualizar estado de preparación de un pedido.
// Pegarlo dentro de backend/server.js, ANTES de app.listen(...).
// Reutiliza app, db, autenticar que YA existen; no ejecutar por separado.

const siguienteEstadoPedido = Object.freeze({
  recibido: 'en_preparacion',
  en_preparacion: 'listo',
  listo: 'entregado'
});

app.patch('/pedidos/:id/estado', autenticar, async (req, res) => {
  const idPedido = Number(req.params.id);
  const estadoNuevo = req.body?.estadoNuevo;

  if (!Number.isSafeInteger(idPedido) || idPedido <= 0) {
    return res.status(400).json({ mensaje: 'Identificador de pedido inválido.' });
  }
  if (!['en_preparacion', 'listo', 'entregado'].includes(estadoNuevo)) {
    return res.status(400).json({ mensaje: 'Estado de destino inválido.' });
  }

  let conexion;
  try {
    conexion = await db.getConnection();
    await conexion.beginTransaction();

    // Rol verificado en la base de datos, nunca en el cuerpo recibido.
    const [usuarios] = await conexion.execute(
      `SELECT rol, activo FROM usuarios WHERE idUsuario = ? LIMIT 1`,
      [req.idUsuario]
    );
    const usuario = usuarios[0];
    if (!usuario || Number(usuario.activo) !== 1) {
      await conexion.rollback();
      return res.status(401).json({ mensaje: 'La cuenta no está disponible.' });
    }
    if (!['empleado', 'administrador'].includes(usuario.rol)) {
      await conexion.rollback();
      return res.status(403).json({ mensaje: 'No tienes permiso para cambiar estados.' });
    }

    // Bloqueo: evita dos cambios de estado al mismo tiempo.
    const [pedidos] = await conexion.execute(
      `SELECT idPedido, folio, estado FROM pedidos WHERE idPedido = ? LIMIT 1 FOR UPDATE`,
      [idPedido]
    );
    const pedido = pedidos[0];
    if (!pedido) {
      await conexion.rollback();
      return res.status(404).json({ mensaje: 'Pedido no encontrado.' });
    }

    const estadoAnterior = pedido.estado;
    if (estadoAnterior === estadoNuevo) {
      await conexion.rollback();
      return res.status(200).json({
        mensaje: 'El pedido ya tenía este estado.',
        pedido: { idPedido, folio: pedido.folio, estado: estadoNuevo },
        cambioAplicado: false
      });
    }

    if (siguienteEstadoPedido[estadoAnterior] !== estadoNuevo) {
      await conexion.rollback();
      return res.status(409).json({
        mensaje: `Transición no permitida: ${estadoAnterior} → ${estadoNuevo}.`
      });
    }

    // Si se entrega, registramos fechaEntregada (la columna ya existe).
    await conexion.execute(
      `UPDATE pedidos
       SET estado = ?,
           fechaEntregada = CASE WHEN ? = 'entregado' THEN CURRENT_TIMESTAMP ELSE fechaEntregada END
       WHERE idPedido = ?`,
      [estadoNuevo, estadoNuevo, idPedido]
    );

    await conexion.execute(
      `INSERT INTO historialEstadosPedido
         (idPedido, estadoAnterior, estadoNuevo, idUsuarioResponsable, observacion)
       VALUES (?, ?, ?, ?, ?)`,
      [idPedido, estadoAnterior, estadoNuevo, req.idUsuario,
        'Actualización por personal de cafetería']
    );

    await conexion.commit();
    return res.status(200).json({
      mensaje: 'Estado del pedido actualizado.',
      pedido: { idPedido, folio: pedido.folio, estado: estadoNuevo },
      cambioAplicado: true
    });
  } catch (error) {
    if (conexion) {
      try { await conexion.rollback(); }
      catch (rollbackError) { console.error('Error al revertir HU10:', rollbackError); }
    }
    if (error.code === 'ER_LOCK_DEADLOCK' || error.code === 'ER_LOCK_WAIT_TIMEOUT') {
      return res.status(409).json({ mensaje: 'El pedido está ocupado. Actualiza e inténtalo de nuevo.' });
    }
    console.error('Error al actualizar estado del pedido:', error);
    return res.status(500).json({ mensaje: 'No fue posible cambiar el estado del pedido.' });
  } finally {
    if (conexion) conexion.release();
  }
});

// SmartFood — HU11: seguimiento de pedidos del estudiante.
// COPIAR dentro de backend/server.js, ANTES de app.listen(...).
// Reutiliza `app`, `db` y el middleware `autenticar`; NO ejecutar solo.

// Agrupa los productos de los pedidos indicados. Los IDs provienen de MySQL;
// los valores se envían siempre como parámetros SQL.
async function hu11ConDetalles(filas) {
  if (filas.length === 0) return [];

  const ids = filas.map(p => p.idPedido);
  const marcadores = ids.map(() => '?').join(',');
  const [productos] = await db.execute(
    `SELECT d.idPedido, d.idProducto,
            COALESCE(pr.nombre, 'Producto sin nombre') AS nombre,
            d.cantidad, d.precioUnitario
     FROM detallePedido d
     LEFT JOIN productos pr ON pr.idProducto = d.idProducto
     WHERE d.idPedido IN (${marcadores})
     ORDER BY d.idPedido ASC, d.idDetalle ASC`,
    ids
  );

  const porPedido = new Map();
  for (const d of productos) {
    const lista = porPedido.get(d.idPedido) ?? [];
    const cantidad = Number(d.cantidad);
    const precioUnitario = Number(d.precioUnitario);
    lista.push({
      idProducto: Number(d.idProducto),
      nombre: d.nombre,
      cantidad,
      precioUnitario,
      subtotal: Math.round(precioUnitario * cantidad * 100) / 100
    });
    porPedido.set(d.idPedido, lista);
  }

  return filas.map(p => ({
    idPedido: Number(p.idPedido),
    folio: p.folio,
    estado: p.estado,
    total: Number(p.total),
    fechaPedido: p.fechaPedido,
    fechaEntregada: p.fechaEntregada,
    detalles: porPedido.get(p.idPedido) ?? []
  }));
}

// No confiamos en un idUsuario recibido del celular. El token validado
// establece req.idUsuario y ese valor filtra SIEMPRE los pedidos.
app.get('/mis-pedidos', autenticar, async (req, res) => {
  try {
    const [usuarios] = await db.execute(
      `SELECT activo FROM usuarios WHERE idUsuario = ? LIMIT 1`,
      [req.idUsuario]
    );
    if (!usuarios[0] || Number(usuarios[0].activo) !== 1) {
      return res.status(401).json({ mensaje: 'La cuenta no está disponible.' });
    }

    const [filas] = await db.execute(
      `SELECT idPedido, folio, estado, total,
              DATE_FORMAT(fechaPedido, '%Y-%m-%d %H:%i:%s') AS fechaPedido,
              DATE_FORMAT(fechaEntregada, '%Y-%m-%d %H:%i:%s') AS fechaEntregada
       FROM pedidos
       WHERE idUsuario = ?
       ORDER BY fechaPedido DESC, idPedido DESC
       LIMIT 30`,
      [req.idUsuario]
    );

    const pedidos = await hu11ConDetalles(filas);
    return res.status(200).json({
      mensaje: 'Tus pedidos se consultaron correctamente.',
      pedidos
    });
  } catch (error) {
    console.error('Error al consultar mis pedidos (HU11):', error);
    return res.status(500).json({ mensaje: 'No fue posible consultar tus pedidos.' });
  }
});

// Detalle individual, útil también para demostrar que otro alumno NO puede
// consultar pedidos ajenos. Devuelve 404 tanto si no existe como si no es suyo.
app.get('/mis-pedidos/:id', autenticar, async (req, res) => {
  const idPedido = Number(req.params.id);
  if (!Number.isSafeInteger(idPedido) || idPedido <= 0) {
    return res.status(400).json({ mensaje: 'Identificador de pedido inválido.' });
  }

  try {
    const [usuarios] = await db.execute(
      `SELECT activo FROM usuarios WHERE idUsuario = ? LIMIT 1`,
      [req.idUsuario]
    );
    if (!usuarios[0] || Number(usuarios[0].activo) !== 1) {
      return res.status(401).json({ mensaje: 'La cuenta no está disponible.' });
    }

    const [filas] = await db.execute(
      `SELECT idPedido, folio, estado, total,
              DATE_FORMAT(fechaPedido, '%Y-%m-%d %H:%i:%s') AS fechaPedido,
              DATE_FORMAT(fechaEntregada, '%Y-%m-%d %H:%i:%s') AS fechaEntregada
       FROM pedidos
       WHERE idPedido = ? AND idUsuario = ?
       LIMIT 1`,
      [idPedido, req.idUsuario]
    );

    if (filas.length === 0) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado.' });
    }

    const [pedido] = await hu11ConDetalles(filas);
    return res.status(200).json({ mensaje: 'Pedido consultado.', pedido });
  } catch (error) {
    console.error('Error al consultar detalle (HU11):', error);
    return res.status(500).json({ mensaje: 'No fue posible consultar el pedido.' });
  }
});

// Iniciamos el servidor
app.listen(PORT, () => {
  console.log(`Servidor funcionando en http://localhost:${PORT}`);
});