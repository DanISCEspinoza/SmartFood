const express = require('express');
const db = require('./db');
const bcrypt = require('bcryptjs');

require('dotenv').config();

const jwt = require('jsonwebtoken');

const { Buffer } = require('node:buffer');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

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

app.post('/pedidos', autenticar, async (req, res) => {

  const productosSolicitados = req.body?.productos;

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

  let conexion;

  try {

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
      `INSERT INTO pedidos (idUsuario, total)
       VALUES (?, ?)`,
      [req.idUsuario, total]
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

// Iniciamos el servidor
app.listen(PORT, () => {
  console.log(`Servidor funcionando en http://localhost:${PORT}`);
});