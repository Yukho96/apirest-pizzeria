const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

// =====================================================
// INGREDIENTES (catálogo completo: de aquí salen los extras)
// =====================================================

const ingredientes = [
  { id: 1,  nombre: "Mozzarella",   alergenos: ["Lácteos"] },
  { id: 2,  nombre: "Tomate",       alergenos: [] },
  { id: 3,  nombre: "Albahaca",     alergenos: [] },
  { id: 4,  nombre: "Pepperoni",    alergenos: [] },
  { id: 5,  nombre: "Gorgonzola",   alergenos: ["Lácteos"] },
  { id: 6,  nombre: "Parmesano",    alergenos: ["Lácteos"] },
  { id: 7,  nombre: "Bacon",        alergenos: [] },
  { id: 8,  nombre: "Huevo",        alergenos: ["Huevo"] },
  { id: 9,  nombre: "Carne picada", alergenos: [] },
  { id: 10, nombre: "Pesto",        alergenos: ["Frutos secos"] }
];

const ing = (...ids) => ids.map(id => ingredientes.find(i => i.id === id));

// =====================================================
// PRODUCTOS
// precio = precio base (tamaño MEDIANO). La app calcula el precio final
// según el tamaño y los ingredientes extra.
// tipo usa los mismos nombres que el enum TipoProducto de la app.
// =====================================================

const productos = [
  // Pizzas
  { id: 1, nombre: "Margarita",     precio: 8.5,  tipo: "PIZZA",  size: null, ingredientes: ing(1, 2, 3) },
  { id: 2, nombre: "Pepperoni",     precio: 9.0,  tipo: "PIZZA",  size: null, ingredientes: ing(1, 4) },
  { id: 3, nombre: "Cuatro Quesos", precio: 10.0, tipo: "PIZZA",  size: null, ingredientes: ing(1, 5, 6) },

  // Pastas
  { id: 4, nombre: "Carbonara",     precio: 9.5,  tipo: "PASTA",  size: null, ingredientes: ing(7, 8, 6) },
  { id: 5, nombre: "Boloñesa",      precio: 9.0,  tipo: "PASTA",  size: null, ingredientes: ing(9, 2) },
  { id: 6, nombre: "Pesto",         precio: 8.5,  tipo: "PASTA",  size: null, ingredientes: ing(10, 6) },

  // Bebidas (sin ingredientes)
  { id: 7, nombre: "Coca-Cola",     precio: 2.5,  tipo: "BEBIDA", size: null, ingredientes: null },
  { id: 8, nombre: "Agua",          precio: 1.5,  tipo: "BEBIDA", size: null, ingredientes: null },
  { id: 9, nombre: "Cerveza",       precio: 3.0,  tipo: "BEBIDA", size: null, ingredientes: null }
];

// Obtener ingredientes
app.get('/ingredientes', (req, res) => {
  res.status(200).json(ingredientes);
});


// Obtener productos
app.get('/productos', (req, res) => {
  res.status(200).json(productos);
});


// =====================================================
// CLIENTES
// =====================================================

let clientes = [
  {
    id: 1,
    dni: "12345678Z",
    nombre: "Juan Pérez",
    direccion: "Calle Falsa 123",
    telefono: "555123456",
    email: "juan@gmail.com",
    password: "1234",
  }
];

// Contador de pedidos y líneas
let siguientePedidoId = 1;
let siguienteLineaId = 1;

// Funciones auxiliares

const clientePublico = (cliente) => {
  // No devolvemos nunca la contraseña
  const { password, ...publico } = cliente;
  return publico;
};

const buscarCliente = (id) => {
  return clientes.find(c => c.id === Number(id));
};

// Obtener todos los clientes
app.get('/clientes', (req, res) => {
  res.status(200).json(clientes.map(clientePublico));
});

// Obtener cliente por ID
app.get('/clientes/:clienteId', (req, res) => {
  const cliente = buscarCliente(req.params.clienteId);

  if (!cliente) {
    return res.status(404).json({
      message: 'Cliente no encontrado'
    });
  }

  res.status(200).json(clientePublico(cliente));
});

// Registrar cliente
app.post('/clientes', (req, res) => {
  const {
    dni,
    nombre,
    direccion,
    telefono,
    email,
    password
  } = req.body;

  if (!dni || !nombre || !direccion ||
      !telefono || !email || !password) {
    return res.status(400).json({
      message: 'Todos los campos son obligatorios'
    });
  }

  const emailExistente = clientes.find(
    c => c.email.toLowerCase() === email.toLowerCase()
  );

  if (emailExistente) {
    return res.status(400).json({
      message: 'El email ya está registrado'
    });
  }

  const dniExistente = clientes.find(
    c => c.dni.toUpperCase() === dni.toUpperCase()
  );

  if (dniExistente) {
    return res.status(400).json({
      message: 'El DNI ya está registrado'
    });
  }

  const nuevoCliente = {
    id: clientes.length > 0
      ? Math.max(...clientes.map(c => c.id)) + 1
      : 1,
    dni,
    nombre,
    direccion,
    telefono,
    email,
    password
  };

  clientes.push(nuevoCliente);

  res.status(201).json(clientePublico(nuevoCliente));
});

// Login
app.post('/clientes/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: 'Email y contraseña son obligatorios'
    });
  }

  const cliente = clientes.find(
    c => c.email.toLowerCase() === email.toLowerCase()
  );

  if (!cliente || cliente.password !== password) {
    return res.status(401).json({
      message: 'Email o contraseña incorrectos'
    });
  }

  res.status(200).json(clientePublico(cliente));
});

// Editar cliente
app.put('/clientes/:clienteId', (req, res) => {
  const cliente = buscarCliente(req.params.clienteId);

  if (!cliente) {
    return res.status(404).json({
      message: 'Cliente no encontrado'
    });
  }

  const {
    dni,
    nombre,
    direccion,
    telefono,
    email,
    password
  } = req.body;

  // Comprobar email duplicado
  if (email !== undefined) {
    const emailExistente = clientes.find(
      c => c.email.toLowerCase() === email.toLowerCase()
        && c.id !== cliente.id
    );

    if (emailExistente) {
      return res.status(400).json({
        message: 'El email ya está registrado por otro cliente'
      });
    }
  }

  // Comprobar DNI duplicado
  if (dni !== undefined) {
    const dniExistente = clientes.find(
      c => c.dni.toUpperCase() === dni.toUpperCase()
        && c.id !== cliente.id
    );

    if (dniExistente) {
      return res.status(400).json({
        message: 'El DNI ya está registrado por otro cliente'
      });
    }
  }

  // Actualizar solamente los campos enviados
  if (dni !== undefined) cliente.dni = dni;
  if (nombre !== undefined) cliente.nombre = nombre;
  if (direccion !== undefined) cliente.direccion = direccion;
  if (telefono !== undefined) cliente.telefono = telefono;
  if (email !== undefined) cliente.email = email;
  // La contraseña NO se cambia aquí: solo con PUT /clientes/:clienteId/password,
  // que exige la contraseña actual.

  res.status(200).json(clientePublico(cliente));
});

// Cambiar la contraseña (exige la contraseña actual).
// Las contraseñas viajan en el CUERPO de la petición, nunca en la URL.
// Cuerpo: { "actual": "...", "nueva": "..." }
app.put('/clientes/:clienteId/password', (req, res) => {
  const cliente = buscarCliente(req.params.clienteId);

  if (!cliente) {
    return res.status(404).json({
      message: 'Cliente no encontrado'
    });
  }

  const { actual, nueva } = req.body;

  if (!actual || !nueva) {
    return res.status(400).json({
      message: 'Debes indicar la contraseña actual y la nueva'
    });
  }

  if (cliente.password !== actual) {
    return res.status(401).json({
      message: 'La contraseña actual no es correcta'
    });
  }

  if (actual === nueva) {
    return res.status(400).json({
      message: 'La nueva contraseña debe ser distinta de la actual'
    });
  }

  cliente.password = nueva;

  res.status(200).json({
    message: 'Contraseña actualizada correctamente'
  });
});


// =====================================================
// PEDIDOS Y LÍNEAS DE PEDIDO
// =====================================================

// Simulación de pedidos almacenados en memoria.
// productoId representa la relación con Producto.
// metodoPago permanece a null en esta práctica.

let pedidos = [];

// -----------------------------------------------------
// FUNCIONES AUXILIARES
// -----------------------------------------------------

// Buscar pedido por ID
const buscarPedido = (id) => {
  return pedidos.find(p => p.id === Number(id));
};

// Buscar producto por ID
const buscarProducto = (id) => {
  return productos.find(p => p.id === Number(id));
};

// Buscar línea y el pedido al que pertenece
const buscarLinea = (lineaId) => {
  for (const pedido of pedidos) {
    const linea = pedido.lineasPedidos.find(
      l => l.id === Number(lineaId)
    );

    if (linea) {
      return { pedido, linea };
    }
  }

  return null;
};

// Calcular subtotal de una línea
const calcularSubtotalLinea = (linea) => {
  const producto = buscarProducto(linea.productoId);

  if (!producto) {
    return 0;
  }

  return producto.precio * linea.cantidad;
};

// Calcular total de un pedido
const calcularTotalPedido = (pedido) => {
  return pedido.lineasPedidos.reduce(
    (total, linea) => total + calcularSubtotalLinea(linea),
    0
  );
};

// Preparar respuesta de una línea
const lineaPublica = (linea) => {
  const producto = buscarProducto(linea.productoId);

  return {
    id: linea.id,
    cantidad: linea.cantidad,
    producto: producto ? { ...producto } : null,
    precioUnitario: producto ? producto.precio : null,
    subtotal: calcularSubtotalLinea(linea)
  };
};

// Preparar respuesta completa de un pedido
const pedidoPublico = (pedido) => {
  return {
    id: pedido.id,
    clienteId: pedido.clienteId,
    fecha: pedido.fecha,
    estadoPedido: pedido.estadoPedido,
    metodoPago: pedido.metodoPago,
    lineasPedidos: pedido.lineasPedidos.map(lineaPublica),
    totalUnidades: pedido.lineasPedidos.reduce(
      (total, linea) => total + linea.cantidad,
      0
    ),
    precioTotal: calcularTotalPedido(pedido)
  };
};

// -----------------------------------------------------
// OBTENER O CREAR PEDIDO PENDIENTE
// -----------------------------------------------------

const obtenerOCrearPedidoPendiente = (cliente) => {

  // Buscar todos los pedidos pendientes del cliente
  const pedidosPendientes = pedidos.filter(
    p => p.clienteId === cliente.id &&
         p.estadoPedido === "PENDIENTE"
  );

  // No puede haber más de un pedido pendiente
  if (pedidosPendientes.length > 1) {
    return null;
  }

  // Si existe uno, reutilizarlo
  if (pedidosPendientes.length === 1) {
    return pedidosPendientes[0];
  }

  // Si no existe ninguno, crear un pedido nuevo
  const nuevoPedido = {
    id: siguientePedidoId++,
    clienteId: cliente.id,
    fecha: new Date().toISOString().slice(0, 10),
    estadoPedido: "PENDIENTE",
    metodoPago: null,
    lineasPedidos: []
  };

  pedidos.push(nuevoPedido);

  return nuevoPedido;
};


// =====================================================
// AÑADIR LÍNEA DE PEDIDO
// POST /pedidos/lineas
// =====================================================

app.post('/pedidos/lineas', (req, res) => {

  const { clienteId, productoId, cantidad } = req.body;

  // Comprobar cliente
  const cliente = buscarCliente(clienteId);

  if (!cliente) {
    return res.status(404).json({
      message: 'Cliente no encontrado'
    });
  }

  // Comprobar producto
  const producto = buscarProducto(productoId);

  if (!producto) {
    return res.status(404).json({
      message: 'Producto no encontrado'
    });
  }

  // Comprobar cantidad
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    return res.status(400).json({
      message: 'La cantidad debe ser un entero mayor que cero'
    });
  }

  // Obtener o crear pedido pendiente
  const pedido = obtenerOCrearPedidoPendiente(cliente);

  // Comprobar que no existan varios pedidos pendientes
  if (!pedido) {
    return res.status(409).json({
      message: 'Hay más de un pedido pendiente para este cliente'
    });
  }

  // Buscar si el producto ya tiene una línea en el pedido
  const lineaExistente = pedido.lineasPedidos.find(
    linea => linea.productoId === producto.id
  );

  if (lineaExistente) {

    // Si existe, sumar la cantidad
    lineaExistente.cantidad += cantidad;

  } else {

    // Si no existe, crear una nueva línea
    pedido.lineasPedidos.push({
      id: siguienteLineaId++,
      productoId: producto.id,
      cantidad
    });
  }

  res.status(201).json(pedidoPublico(pedido));
});


// =====================================================
// ACTUALIZAR LÍNEA DE PEDIDO
// PUT /pedidos/lineas/:lineaId
// =====================================================

app.put('/pedidos/lineas/:lineaId', (req, res) => {

  const { cantidad } = req.body;

  // Comprobar cantidad
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    return res.status(400).json({
      message: 'La cantidad debe ser un entero mayor que cero'
    });
  }

  // Buscar línea y pedido al que pertenece
  const resultado = buscarLinea(req.params.lineaId);

  if (!resultado) {
    return res.status(404).json({
      message: 'Línea de pedido no encontrada'
    });
  }

  const { pedido, linea } = resultado;

  // Solo se pueden modificar pedidos pendientes
  if (pedido.estadoPedido !== "PENDIENTE") {
    return res.status(400).json({
      message: 'No se puede modificar un pedido que no está pendiente'
    });
  }

  // Sustituir cantidad
  linea.cantidad = cantidad;

  res.status(200).json(pedidoPublico(pedido));
});


// =====================================================
// ELIMINAR LÍNEA DE PEDIDO
// DELETE /pedidos/lineas/:lineaId
// =====================================================

app.delete('/pedidos/lineas/:lineaId', (req, res) => {

  const resultado = buscarLinea(req.params.lineaId);

  if (!resultado) {
    return res.status(404).json({
      message: 'Línea de pedido no encontrada'
    });
  }

  const { pedido, linea } = resultado;

  // Solo se pueden modificar pedidos pendientes
  if (pedido.estadoPedido !== "PENDIENTE") {
    return res.status(400).json({
      message: 'No se puede modificar un pedido que no está pendiente'
    });
  }

  // Eliminar la línea del pedido
  pedido.lineasPedidos = pedido.lineasPedidos.filter(
    l => l.id !== linea.id
  );

  res.status(200).json(pedidoPublico(pedido));
});


// =====================================================
// OBTENER LÍNEAS DE UN PEDIDO
// GET /pedidos/:pedidoId/lineas
// =====================================================

app.get('/pedidos/:pedidoId/lineas', (req, res) => {

  const pedido = buscarPedido(req.params.pedidoId);

  if (!pedido) {
    return res.status(404).json({
      message: 'Pedido no encontrado'
    });
  }

  res.status(200).json({
    pedidoId: pedido.id,
    lineasPedidos: pedido.lineasPedidos.map(lineaPublica),
    totalUnidades: pedido.lineasPedidos.reduce(
      (total, linea) => total + linea.cantidad,
      0
    ),
    precioTotal: calcularTotalPedido(pedido)
  });
});


// =====================================================
// OBTENER PEDIDOS DE UN CLIENTE
// GET /pedidos/cliente/:clienteId
// =====================================================

app.get('/pedidos/cliente/:clienteId', (req, res) => {

  const cliente = buscarCliente(req.params.clienteId);

  if (!cliente) {
    return res.status(404).json({
      message: 'Cliente no encontrado'
    });
  }

  const pedidosCliente = pedidos
    .filter(p => p.clienteId === cliente.id)
    .map(pedidoPublico);

  res.status(200).json(pedidosCliente);
});


// =====================================================
// INICIAR SERVIDOR
// =====================================================

app.listen(port, () => {
  console.log(`Servidor escuchando en el puerto: ${port}`);
});
