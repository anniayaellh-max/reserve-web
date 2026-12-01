// Capa de datos de True-Reserve.
// - Si NEXT_PUBLIC_API_URL está definida → usa la API Flask (cookie de sesión).
// - Si no → modo demo con localStorage (funciona sin backend).

export type Rol = "Administrador" | "Trabajador";

export interface Usuario {
  id_usuario: number;
  nombre: string;
  rut: string;
  correo: string;
  rol: Rol;
  estado: "Activo" | "Inactivo";
}

export interface Reserva {
  id_reserva: number;
  id_espacio: number;
  id_usuario: number;
  registrado_por: string;
  nombre_cliente: string;
  telefono_cliente: string;
  cantidad_personas: number;
  fecha_estado_checkin: string;
  fecha_estado_checkout: string;
  estado_reserva: "Activa" | "Finalizada";
}

export interface Espacio {
  id_espacio: number;
  nombre_codigo: string;
  tipo: "Cabana" | "Paseo";
  capacidad: number;
  precio_referencia: number;
  estado_disponibilidad: "Disponible" | "Ocupado";
  cantidad_dormitorios?: number | null;
  duracion_viaje?: string | null;
  horario_salida?: string | null;
  reserva?: Reserva | null;
}

export interface DatosCliente {
  nombre_cliente: string;
  telefono_cliente: string;
  cantidad_personas: number;
}

export type NuevoEspacio = Omit<Espacio, "id_espacio" | "estado_disponibilidad" | "reserva">;
export type NuevoUsuario = Pick<Usuario, "nombre" | "rut" | "correo" | "rol"> & { contrasena: string };
// Registro público: crea el negocio y su cuenta Administrador.
export interface NuevoRegistro {
  negocio_nombre: string;
  rubro: string;
  ubicacion: string;
  telefono: string;
  nombre: string;
  rut: string;
  correo: string;
  contrasena: string;
}

// Registro de Trabajador: se une a un negocio existente y queda Inactivo hasta que el Administrador lo active.
export interface NuevoTrabajadorRegistro {
  id_negocio: number;
  nombre: string;
  rut: string;
  correo: string;
  contrasena: string;
}
export interface NegocioPublico {
  id_negocio: number;
  nombre: string;
}

/** Validación compartida (la API vuelve a validar todo en el servidor). */
export function validarRegistro(d: NuevoRegistro | NuevoTrabajadorRegistro): string | null {
  if (Object.values(d).some((v) => (typeof v === "string" ? !v.trim() : !v))) return "Completa todos los campos";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.correo.trim())) return "El correo no es válido";
  if (d.contrasena.length < 8 || d.contrasena.length > 128) return "La contraseña debe tener entre 8 y 128 caracteres";
  return null;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;
export const MODO_DEMO = !API_URL;

// ---------------- Modo API (Flask) ----------------
async function http<T>(ruta: string, metodo = "GET", cuerpo?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      credentials: "include",
      headers: cuerpo ? { "Content-Type": "application/json" } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new Error("No se pudo conectar con el servidor");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Ocurrió un error, intenta nuevamente");
  return data as T;
}

const apiFlask = {
  login: (correo: string, contrasena: string) => http<Usuario>("/api/auth/login", "POST", { correo, contrasena }),
  registro: (d: NuevoRegistro) => http("/api/auth/registro", "POST", d),
  negocios: () => http<NegocioPublico[]>("/api/auth/negocios"),
  registroTrabajador: (d: NuevoTrabajadorRegistro) => http("/api/auth/registro-trabajador", "POST", d),
  logout: () => http("/api/auth/logout", "POST"),
  me: () => http<Usuario>("/api/auth/yo").catch(() => null),
  espacios: () => http<Espacio[]>("/api/espacios"),
  espaciosPublicos: () => http<Espacio[]>("/api/publico/espacios"),
  crearEspacio: (e: NuevoEspacio) => http("/api/espacios", "POST", e),
  eliminarEspacio: (id: number) => http(`/api/espacios/${id}`, "DELETE"),
  checkin: (id: number, d: DatosCliente) => http(`/api/espacios/${id}/checkin`, "POST", d),
  checkout: (id: number) => http(`/api/espacios/${id}/checkout`, "POST"),
  editarReserva: (id: number, d: DatosCliente) => http(`/api/reservas/${id}`, "PATCH", d),
  usuarios: () => http<Usuario[]>("/api/usuarios"),
  crearUsuario: (u: NuevoUsuario) => http("/api/usuarios", "POST", u),
  estadoUsuario: (id: number, estado: Usuario["estado"]) => http(`/api/usuarios/${id}/estado`, "PATCH", { estado }),
  eliminarUsuario: (id: number) => http(`/api/usuarios/${id}`, "DELETE"),
};

// ---------------- Modo demo (localStorage) ----------------
// Solo para pruebas en el navegador: las credenciales demo NO son secretos reales.
interface BD {
  usuarios: (Usuario & { contrasena: string })[];
  espacios: Espacio[];
  reservas: Reserva[];
  sesion: number | null;
}

const CLAVE = "truereserve-demo";

function semilla(): BD {
  const esp = (id: number, codigo: string, tipo: Espacio["tipo"], cap: number, precio: number, extra: Partial<Espacio>): Espacio => ({
    id_espacio: id, nombre_codigo: codigo, tipo, capacidad: cap, precio_referencia: precio, estado_disponibilidad: "Disponible", ...extra,
  });
  return {
    usuarios: [
      { id_usuario: 1, nombre: "Camila Soto", rut: "18.456.789-2", correo: "admin@truereserve.cl", rol: "Administrador", estado: "Activo", contrasena: "admin123" },
      { id_usuario: 2, nombre: "Diego Rojas", rut: "19.123.456-7", correo: "trabajador@truereserve.cl", rol: "Trabajador", estado: "Activo", contrasena: "trabajo123" },
    ],
    espacios: [
      esp(1, "CAB-01", "Cabana", 4, 65000, { cantidad_dormitorios: 2 }),
      esp(2, "CAB-02", "Cabana", 6, 85000, { cantidad_dormitorios: 3 }),
      esp(3, "CAB-03", "Cabana", 2, 45000, { cantidad_dormitorios: 1 }),
      esp(4, "LAN-01", "Paseo", 6, 25000, { duracion_viaje: "1 h 30 min", horario_salida: "11:00" }),
      esp(5, "LAN-02", "Paseo", 10, 18000, { duracion_viaje: "45 min", horario_salida: "15:30" }),
    ],
    reservas: [],
    sesion: null,
  };
}

function leer(): BD {
  try {
    const raw = localStorage.getItem(CLAVE);
    if (raw) return JSON.parse(raw);
  } catch {}
  const bd = semilla();
  guardar(bd);
  return bd;
}

function guardar(bd: BD) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(bd));
  } catch {}
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const sinClave = ({ contrasena: _c, ...u }: Usuario & { contrasena: string }): Usuario => u;
const siguienteId = (lista: { [k: string]: unknown }[], campo: string) =>
  Math.max(0, ...lista.map((x) => Number(x[campo]))) + 1;
const ahora = () => new Date().toLocaleString("sv-SE").slice(0, 16);

function sesion(bd: BD, soloAdmin = false) {
  const u = bd.usuarios.find((x) => x.id_usuario === bd.sesion && x.estado === "Activo");
  if (!u) throw new Error("Debes iniciar sesión");
  if (soloAdmin && u.rol !== "Administrador") throw new Error("No tienes permisos para esta acción");
  return u;
}

function validarCliente(d: DatosCliente) {
  if (!d.nombre_cliente?.trim() || !d.telefono_cliente?.trim() || !(d.cantidad_personas > 0))
    throw new Error("Completa nombre, teléfono y cantidad de personas");
}

function conReserva(bd: BD, e: Espacio): Espacio {
  const r = bd.reservas.filter((x) => x.id_espacio === e.id_espacio).at(-1) ?? null;
  return { ...e, reserva: r };
}

const apiDemo = {
  async login(correo: string, contrasena: string) {
    const bd = leer();
    const u = bd.usuarios.find((x) => x.correo.toLowerCase() === correo.trim().toLowerCase());
    if (!u || u.contrasena !== contrasena) throw new Error("Credenciales inválidas");
    if (u.estado !== "Activo") throw new Error("Cuenta inactiva");
    bd.sesion = u.id_usuario;
    guardar(bd);
    return sinClave(u);
  },
  // En modo demo hay un solo negocio: el registro crea un Administrador en él.
  async registro(d: NuevoRegistro) {
    const falla = validarRegistro(d);
    if (falla) throw new Error(falla);
    const bd = leer();
    const correo = d.correo.trim().toLowerCase();
    if (bd.usuarios.some((x) => x.correo.toLowerCase() === correo || x.rut === d.rut.trim()))
      throw new Error("No se pudo registrar con esos datos");
    bd.usuarios.push({
      id_usuario: siguienteId(bd.usuarios as never, "id_usuario"), nombre: d.nombre.trim(), rut: d.rut.trim(),
      correo, rol: "Administrador", estado: "Activo", contrasena: d.contrasena,
    });
    guardar(bd);
  },
  async negocios(): Promise<NegocioPublico[]> {
    return [{ id_negocio: 1, nombre: "Negocio demo" }];
  },
  async registroTrabajador(d: NuevoTrabajadorRegistro) {
    const falla = validarRegistro(d);
    if (falla) throw new Error(falla);
    const bd = leer();
    const correo = d.correo.trim().toLowerCase();
    if (bd.usuarios.some((x) => x.correo.toLowerCase() === correo || x.rut === d.rut.trim()))
      throw new Error("No se pudo registrar con esos datos");
    bd.usuarios.push({
      id_usuario: siguienteId(bd.usuarios as never, "id_usuario"), nombre: d.nombre.trim(), rut: d.rut.trim(),
      correo, rol: "Trabajador", estado: "Inactivo", contrasena: d.contrasena, // pendiente de aprobación
    });
    guardar(bd);
  },
  async logout() {
    const bd = leer();
    bd.sesion = null;
    guardar(bd);
  },
  async me() {
    try { return sinClave(sesion(leer())); } catch { return null; }
  },
  async espacios() {
    const bd = leer();
    sesion(bd);
    return bd.espacios.map((e) => conReserva(bd, e));
  },
  async espaciosPublicos() {
    return leer().espacios;
  },
  async crearEspacio(e: NuevoEspacio) {
    const bd = leer();
    sesion(bd);
    if (!e.nombre_codigo.trim() || !(e.capacidad > 0) || !(e.precio_referencia > 0)) throw new Error("Completa todos los campos con valores válidos");
    if (e.tipo === "Cabana" && !(Number(e.cantidad_dormitorios) > 0)) throw new Error("Indica la cantidad de dormitorios");
    if (e.tipo === "Paseo" && (!e.duracion_viaje?.trim() || !e.horario_salida?.trim())) throw new Error("Indica duración y horario de salida");
    bd.espacios.push({ ...e, id_espacio: siguienteId(bd.espacios as never, "id_espacio"), estado_disponibilidad: "Disponible" });
    guardar(bd);
  },
  async eliminarEspacio(id: number) {
    const bd = leer();
    sesion(bd, true);
    const e = bd.espacios.find((x) => x.id_espacio === id);
    if (!e) throw new Error("Espacio no encontrado");
    if (e.estado_disponibilidad === "Ocupado") throw new Error("Haz check-out antes de eliminar el espacio");
    bd.espacios = bd.espacios.filter((x) => x.id_espacio !== id);
    bd.reservas = bd.reservas.filter((x) => x.id_espacio !== id);
    guardar(bd);
  },
  async checkin(id: number, d: DatosCliente) {
    const bd = leer();
    const u = sesion(bd);
    validarCliente(d);
    const e = bd.espacios.find((x) => x.id_espacio === id);
    if (!e) throw new Error("Espacio no encontrado");
    if (e.estado_disponibilidad !== "Disponible") throw new Error("El espacio ya está ocupado");
    if (d.cantidad_personas > e.capacidad) throw new Error("La cantidad de personas supera la capacidad");
    bd.reservas.push({
      id_reserva: siguienteId(bd.reservas as never, "id_reserva"), id_espacio: id, id_usuario: u.id_usuario, registrado_por: u.nombre,
      nombre_cliente: d.nombre_cliente.trim(), telefono_cliente: d.telefono_cliente.trim(), cantidad_personas: d.cantidad_personas,
      fecha_estado_checkin: ahora(), fecha_estado_checkout: "", estado_reserva: "Activa",
    });
    e.estado_disponibilidad = "Ocupado";
    guardar(bd);
  },
  async checkout(id: number) {
    const bd = leer();
    sesion(bd);
    const e = bd.espacios.find((x) => x.id_espacio === id);
    if (!e) throw new Error("Espacio no encontrado");
    bd.reservas.filter((r) => r.id_espacio === id && r.estado_reserva === "Activa").forEach((r) => {
      r.estado_reserva = "Finalizada";
      r.fecha_estado_checkout = ahora();
    });
    e.estado_disponibilidad = "Disponible";
    guardar(bd);
  },
  async editarReserva(id: number, d: DatosCliente) {
    const bd = leer();
    sesion(bd);
    validarCliente(d);
    const r = bd.reservas.find((x) => x.id_reserva === id);
    if (!r) throw new Error("Reserva no encontrada");
    Object.assign(r, { nombre_cliente: d.nombre_cliente.trim(), telefono_cliente: d.telefono_cliente.trim(), cantidad_personas: d.cantidad_personas });
    guardar(bd);
  },
  async usuarios() {
    const bd = leer();
    sesion(bd, true);
    return bd.usuarios.map(sinClave);
  },
  async crearUsuario(u: NuevoUsuario) {
    const bd = leer();
    sesion(bd, true);
    if (!u.nombre.trim() || !u.rut.trim() || !u.correo.includes("@")) throw new Error("Completa nombre, RUT, correo y rol válidos");
    if (u.contrasena.length < 8) throw new Error("La contraseña debe tener entre 8 y 128 caracteres");
    if (bd.usuarios.some((x) => x.correo.toLowerCase() === u.correo.toLowerCase() || x.rut === u.rut)) throw new Error("Ya existe un usuario con ese correo o RUT");
    bd.usuarios.push({ ...u, correo: u.correo.toLowerCase(), id_usuario: siguienteId(bd.usuarios as never, "id_usuario"), estado: "Activo" });
    guardar(bd);
  },
  async estadoUsuario(id: number, estado: Usuario["estado"]) {
    const bd = leer();
    const yo = sesion(bd, true);
    if (id === yo.id_usuario) throw new Error("No puedes modificar tu propia cuenta principal");
    const u = bd.usuarios.find((x) => x.id_usuario === id);
    if (!u) throw new Error("Usuario no encontrado");
    u.estado = estado;
    guardar(bd);
  },
  async eliminarUsuario(id: number) {
    const bd = leer();
    const yo = sesion(bd, true);
    if (id === yo.id_usuario) throw new Error("No puedes modificar tu propia cuenta principal");
    if (bd.reservas.some((r) => r.id_usuario === id)) throw new Error("Tiene reservas registradas (trazabilidad): desactívalo en vez de eliminarlo");
    bd.usuarios = bd.usuarios.filter((x) => x.id_usuario !== id);
    guardar(bd);
  },
};

export const api = MODO_DEMO ? apiDemo : apiFlask;
