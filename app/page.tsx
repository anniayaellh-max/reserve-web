"use client";

import { useCallback, useEffect, useState } from "react";
import { api, MODO_DEMO, validarRegistro, type DatosCliente, type Espacio, type NegocioPublico, type NuevoEspacio, type NuevoRegistro, type NuevoTrabajadorRegistro, type Usuario } from "@/lib/api";

type Vista = "login" | "registro" | "visitante" | "tablero" | "trabajadores";

const NOMBRE_VISTA: Record<Vista, string> = {
  login: "Inicio de sesión", registro: "Crear cuenta", visitante: "Disponibilidad", tablero: "Tablero", trabajadores: "Trabajadores",
};

// Página "padre" de cada vista: a dónde lleva Volver cuando no hay historial (login es la página inicial).
const PADRE: Record<Vista, Vista | null> = {
  login: null, registro: "login", visitante: "login", tablero: "login", trabajadores: "tablero",
};

/* Botón Volver reutilizable (mismo estilo en páginas y ventanas) */
function BotonVolver({ texto, onClick, className = "" }: { texto: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full border border-sky-700 bg-white px-4 py-2 text-sm font-medium text-sky-800 shadow-sm hover:bg-sky-50 ${className}`}
    >
      <span aria-hidden>←</span> {texto}
    </button>
  );
}

const clp = (n: number) => "$" + n.toLocaleString("es-CL");
const input = "w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900";
const boton = "rounded px-3 py-2 text-sm font-medium text-white disabled:opacity-50";

export default function Home() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [vista, setVista] = useState<Vista | null>(null);
  const [historial, setHistorial] = useState<Vista[]>([]); // páginas anteriores, para el botón Volver

  // Ir a otra página guardando la actual en el historial
  function ir(nueva: Vista) {
    if (vista && vista !== nueva) setHistorial((h) => [...h, vista]);
    setVista(nueva);
  }

  // Destino de Volver: la página anterior del historial o, si no hay, la página padre
  const destino: Vista | null = historial.at(-1) ?? (vista ? PADRE[vista] : null);
  const saleDeSesion = destino === "login" && usuario !== null;

  function volver() {
    if (historial.length > 0) {
      setHistorial((h) => h.slice(0, -1));
      setVista(historial.at(-1)!);
    } else if (saleDeSesion) {
      if (confirm("Volver al inicio de sesión cerrará tu sesión. ¿Continuar?")) salir();
    } else {
      setVista(destino ?? "login");
    }
  }

  // Al iniciar o cerrar sesión se reinicia el historial (no se vuelve al login estando dentro)
  function entrarAlTablero(u: Usuario) {
    setUsuario(u);
    setHistorial([]);
    setVista("tablero");
  }

  useEffect(() => {
    api.me().then((u) => {
      setUsuario(u);
      setVista(u ? "tablero" : "login");
    });
  }, []);

  async function salir() {
    await api.logout().catch(() => {});
    setUsuario(null);
    setHistorial([]);
    setVista("login");
  }

  if (!vista) return <p className="p-8 text-gray-500">Cargando…</p>;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="flex flex-wrap items-center justify-between gap-2 bg-sky-800 px-4 py-3 text-white">
        <h1 className="text-lg font-bold">True-Reserve</h1>
        {usuario && (
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <button onClick={() => ir("tablero")} className="rounded px-2 py-1 hover:bg-sky-700">Tablero</button>
            {usuario.rol === "Administrador" && (
              <button onClick={() => ir("trabajadores")} className="rounded px-2 py-1 hover:bg-sky-700">Trabajadores</button>
            )}
            <span className="opacity-80">{usuario.nombre} ({usuario.rol})</span>
            <button onClick={salir} className="rounded bg-sky-900 px-2 py-1">Salir</button>
          </nav>
        )}
      </header>
      {MODO_DEMO && (
        <p className="bg-amber-100 px-4 py-1 text-xs text-amber-900">Modo demo: datos guardados en este navegador (sin NEXT_PUBLIC_API_URL).</p>
      )}
      <main className="mx-auto max-w-6xl p-4">
        {destino && (
          <BotonVolver
            onClick={volver}
            className="mb-4"
            texto={saleDeSesion ? "Volver al inicio de sesión (cerrar sesión)" : `Volver a ${NOMBRE_VISTA[destino]}`}
          />
        )}
        {vista === "login" && (
          <Login
            onLogin={entrarAlTablero}
            onVisitante={() => ir("visitante")}
            onRegistro={() => ir("registro")}
          />
        )}
        {vista === "registro" && (
          <Registro
            onLogin={entrarAlTablero}
            onVolver={volver}
          />
        )}
        {vista === "visitante" && <Visitante />}
        {vista === "tablero" && usuario && <Tablero esAdmin={usuario.rol === "Administrador"} />}
        {vista === "trabajadores" && usuario?.rol === "Administrador" && <Trabajadores yo={usuario} />}
      </main>
    </div>
  );
}

/* ---------------- HU-01 Login ---------------- */
function Login({ onLogin, onVisitante, onRegistro }: { onLogin: (u: Usuario) => void; onVisitante: () => void; onRegistro: () => void }) {
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function entrar() {
    setError("");
    if (!correo.trim() || !clave) return setError("Ingresa correo y contraseña");
    setCargando(true);
    try {
      onLogin(await api.login(correo, clave));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="mx-auto mt-8 max-w-sm rounded-lg bg-white p-6 shadow">
      <h2 className="mb-4 text-xl font-semibold">Iniciar sesión</h2>
      <form onSubmit={(e) => { e.preventDefault(); entrar(); }} className="space-y-3">
        <input className={input} type="email" placeholder="Correo" value={correo} onChange={(e) => setCorreo(e.target.value)} />
        <input className={input} type="password" placeholder="Contraseña" value={clave} onChange={(e) => setClave(e.target.value)} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={cargando} className={`${boton} w-full bg-sky-700`}>{cargando ? "Ingresando…" : "Ingresar"}</button>
      </form>
      <div className="mt-5 border-t pt-4 text-sm">
        {/* Sin accesos directos con credenciales fijas: para entrar como Administrador o Trabajador hay que tener cuenta registrada */}
        <button onClick={onVisitante} className={`${boton} w-full bg-teal-600`} title="Ver disponibilidad sin iniciar sesión">Entrar como visitante</button>
        <button onClick={onRegistro} className="mt-3 w-full text-sky-700 underline">¿No tienes cuenta? Regístrate</button>
      </div>
    </div>
  );
}

/* ---------------- Registro de cuenta (negocio + Administrador) ---------------- */
const REGISTRO_VACIO: NuevoRegistro = {
  negocio_nombre: "", rubro: "", ubicacion: "", telefono: "", nombre: "", rut: "", correo: "", contrasena: "",
};

function Registro({ onLogin, onVolver }: { onLogin: (u: Usuario) => void; onVolver: () => void }) {
  const [rol, setRol] = useState<Usuario["rol"]>("Administrador");
  const [f, setF] = useState(REGISTRO_VACIO);
  const [idNegocio, setIdNegocio] = useState("");
  const [negocios, setNegocios] = useState<NegocioPublico[]>([]);
  const [confirmar, setConfirmar] = useState("");
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [cargando, setCargando] = useState(false);
  const set = (k: keyof NuevoRegistro) => (ev: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: ev.target.value });
  const esTrabajador = rol === "Trabajador";

  useEffect(() => {
    if (esTrabajador) api.negocios().then(setNegocios).catch((e) => setError(e.message));
  }, [esTrabajador]);

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    setError("");
    const trabajador: NuevoTrabajadorRegistro = {
      id_negocio: Number(idNegocio), nombre: f.nombre, rut: f.rut, correo: f.correo, contrasena: f.contrasena,
    };
    const falla = esTrabajador ? validarRegistro(trabajador) : validarRegistro(f);
    if (falla) return setError(esTrabajador && !idNegocio ? "Elige el negocio al que perteneces" : falla);
    if (f.contrasena !== confirmar) return setError("Las contraseñas no coinciden");
    setCargando(true);
    try {
      if (esTrabajador) {
        await api.registroTrabajador(trabajador);
        setExito("Cuenta creada. El administrador del negocio debe activarla antes de que puedas ingresar.");
      } else {
        await api.registro(f);
        onLogin(await api.login(f.correo, f.contrasena)); // el Administrador entra directo
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }

  if (exito)
    return (
      <div className="mx-auto mt-8 max-w-lg rounded-lg bg-white p-6 text-center shadow">
        <p className="mb-4 text-green-700">{exito}</p>
        <button onClick={onVolver} className={`${boton} bg-sky-700`}>Volver al inicio de sesión</button>
      </div>
    );

  return (
    <div className="mx-auto mt-8 max-w-lg rounded-lg bg-white p-6 shadow">
      <h2 className="mb-4 text-xl font-semibold">Crear cuenta</h2>
      <form onSubmit={enviar} className="space-y-4">
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-medium text-gray-600">Tipo de cuenta</legend>
          {(["Administrador", "Trabajador"] as const).map((r) => (
            <label key={r} className={`cursor-pointer rounded border-2 p-3 text-sm ${rol === r ? "border-sky-600 bg-sky-50" : "border-gray-200"}`}>
              <input type="radio" name="rol" className="mr-2" checked={rol === r} onChange={() => { setRol(r); setError(""); }} />
              <b>{r}</b>
              <span className="block text-xs text-gray-500">
                {r === "Administrador" ? "Registro mi negocio y lo administro" : "Me uno a un negocio existente (requiere aprobación)"}
              </span>
            </label>
          ))}
        </fieldset>

        {esTrabajador ? (
          <fieldset>
            <legend className="mb-1 text-sm font-medium text-gray-600">Negocio</legend>
            <select className={input} value={idNegocio} onChange={(e) => setIdNegocio(e.target.value)}>
              <option value="">Elige tu negocio…</option>
              {negocios.map((n) => <option key={n.id_negocio} value={n.id_negocio}>{n.nombre}</option>)}
            </select>
          </fieldset>
        ) : (
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="mb-1 text-sm font-medium text-gray-600">Datos del negocio</legend>
            <input className={input} placeholder="Nombre del negocio" value={f.negocio_nombre} onChange={set("negocio_nombre")} />
            <input className={input} placeholder="Rubro (ej: Cabañas)" value={f.rubro} onChange={set("rubro")} />
            <input className={input} placeholder="Ubicación" value={f.ubicacion} onChange={set("ubicacion")} />
            <input className={input} placeholder="Teléfono" value={f.telefono} onChange={set("telefono")} />
          </fieldset>
        )}

        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-medium text-gray-600">Tus datos</legend>
          <input className={input} placeholder="Nombre completo" value={f.nombre} onChange={set("nombre")} />
          <input className={input} placeholder="RUT" value={f.rut} onChange={set("rut")} />
          <input className={`${input} sm:col-span-2`} type="email" placeholder="Correo" value={f.correo} onChange={set("correo")} />
          <input className={input} type="password" placeholder="Contraseña (mín. 8)" value={f.contrasena} onChange={set("contrasena")} />
          <input className={input} type="password" placeholder="Repetir contraseña" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
        </fieldset>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={cargando} className={`${boton} w-full bg-green-600`}>
          {cargando ? "Creando cuenta…" : `Crear cuenta de ${rol}`}
        </button>
      </form>
      <button onClick={onVolver} className="mt-3 w-full text-sm text-sky-700 underline">Ya tengo cuenta, iniciar sesión</button>
    </div>
  );
}

/* ---------------- Vista pública ---------------- */
/* ---------------- Filtro por tipo: Cabañas / Paseos en lancha ---------------- */
type FiltroTipo = "Todos" | "Cabana" | "Paseo";

function SelectorTipo({ valor, onCambio }: { valor: FiltroTipo; onCambio: (v: FiltroTipo) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="font-medium">Mostrar:</span>
      <select value={valor} onChange={(ev) => onCambio(ev.target.value as FiltroTipo)} className="rounded border border-gray-400 px-2 py-1">
        <option value="Todos">Todos</option>
        <option value="Cabana">Cabañas</option>
        <option value="Paseo">Paseos en lancha</option>
      </select>
    </label>
  );
}

function filtrarPorTipo(espacios: Espacio[], filtro: FiltroTipo) {
  return filtro === "Todos" ? espacios : espacios.filter((e) => e.tipo === filtro);
}

function Visitante() {
  const [espacios, setEspacios] = useState<Espacio[]>([]);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState<FiltroTipo>("Todos");
  useEffect(() => { api.espaciosPublicos().then(setEspacios).catch((e) => setError(e.message)); }, []);
  const visibles = filtrarPorTipo(espacios, filtro);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Disponibilidad</h2>
        <SelectorTipo valor={filtro} onCambio={setFiltro} />
      </div>
      {error && <p className="text-red-600">{error}</p>}
      {!error && espacios.length > 0 && visibles.length === 0 && <p className="text-sm text-gray-500">No hay espacios de este tipo.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visibles.map((e) => <Tarjeta key={e.id_espacio} e={e} />)}
      </div>
    </>
  );
}

/* ---------------- HU-02 Tarjeta verde/rojo ---------------- */
function Tarjeta({ e, children, onClick }: { e: Espacio; children?: React.ReactNode; onClick?: () => void }) {
  const libre = e.estado_disponibilidad === "Disponible";
  return (
    <div className={`rounded-lg border-2 p-4 ${libre ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50"}`}>
      <div onClick={onClick} className={onClick ? "cursor-pointer" : ""} title={onClick ? "Ver ficha" : undefined}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">{e.nombre_codigo}</h3>
          <span className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${libre ? "bg-green-600" : "bg-red-600"}`}>
            {e.estado_disponibilidad}
          </span>
        </div>
        <p className="text-sm text-gray-600">{e.tipo === "Cabana" ? "Cabaña" : "Paseo en lancha"}</p>
        <ul className="mt-2 text-sm">
          <li>Capacidad: {e.capacidad} personas</li>
          <li>Precio: {clp(e.precio_referencia)}</li>
          {e.tipo === "Cabana" ? (
            <li>Dormitorios: {e.cantidad_dormitorios}</li>
          ) : (
            <li>Duración: {e.duracion_viaje} · Salida: {e.horario_salida}</li>
          )}
        </ul>
      </div>
      {children}
    </div>
  );
}

/* ---------------- Tablero (HU-02 a HU-06) ---------------- */
function Tablero({ esAdmin }: { esAdmin: boolean }) {
  const [espacios, setEspacios] = useState<Espacio[]>([]);
  const [error, setError] = useState("");
  const [checkinDe, setCheckinDe] = useState<Espacio | null>(null);
  const [fichaDe, setFichaDe] = useState<Espacio | null>(null);
  const [mostrarNuevo, setMostrarNuevo] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setEspacios(await api.espacios());
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos
  useEffect(() => { cargar(); }, [cargar]);

  async function accion(fn: () => Promise<unknown>) {
    setError("");
    try {
      await fn();
      await cargar();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const [filtro, setFiltro] = useState<FiltroTipo>("Todos");
  const visibles = filtrarPorTipo(espacios, filtro);
  const libres = visibles.filter((e) => e.estado_disponibilidad === "Disponible").length;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">
          Tablero <span className="text-sm font-normal text-gray-500">({libres} disponibles / {visibles.length - libres} ocupados)</span>
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <SelectorTipo valor={filtro} onCambio={setFiltro} />
          <button onClick={() => setMostrarNuevo(!mostrarNuevo)} className={`${boton} bg-sky-700`}>
            {mostrarNuevo ? "Cerrar" : "+ Nuevo espacio"}
          </button>
        </div>
      </div>
      {error && <p className="mb-3 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      {mostrarNuevo && <NuevoEspacioForm onCreado={() => { setMostrarNuevo(false); cargar(); }} />}

      {espacios.length > 0 && visibles.length === 0 && <p className="mb-3 text-sm text-gray-500">No hay espacios de este tipo.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visibles.map((e) => (
          <Tarjeta key={e.id_espacio} e={e} onClick={() => setFichaDe(e)}>
            <div className="mt-3 flex gap-2">
              {e.estado_disponibilidad === "Disponible" ? (
                <button onClick={() => setCheckinDe(e)} className={`${boton} flex-1 bg-green-600`}>Check-in</button>
              ) : (
                <button onClick={() => accion(() => api.checkout(e.id_espacio))} className={`${boton} flex-1 bg-red-600`}>Check-out</button>
              )}
              {esAdmin && (<button
                onClick={() => confirm(`¿Eliminar ${e.nombre_codigo}?`) && accion(() => api.eliminarEspacio(e.id_espacio))}
                className="rounded border border-gray-400 px-3 py-2 text-sm"
              >
                Eliminar
              </button>)}
            </div>
          </Tarjeta>
        ))}
      </div>

      {checkinDe && (
        <Modal titulo={`Check-in ${checkinDe.nombre_codigo}`} onCerrar={() => setCheckinDe(null)}>
          <FormCliente
            textoBoton="Confirmar check-in"
            onGuardar={async (d) => { await api.checkin(checkinDe.id_espacio, d); setCheckinDe(null); cargar(); }}
          />
        </Modal>
      )}
      {fichaDe && <Ficha e={fichaDe} onCerrar={() => setFichaDe(null)} onGuardado={() => { setFichaDe(null); cargar(); }} />}
    </>
  );
}

/* ---------------- HU-03 / HU-05 formulario de cliente ---------------- */
function FormCliente({ inicial, textoBoton, onGuardar }: { inicial?: DatosCliente; textoBoton: string; onGuardar: (d: DatosCliente) => Promise<void> }) {
  const [nombre, setNombre] = useState(inicial?.nombre_cliente ?? "");
  const [tel, setTel] = useState(inicial?.telefono_cliente ?? "");
  const [personas, setPersonas] = useState(String(inicial?.cantidad_personas ?? ""));
  const [error, setError] = useState("");

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    setError("");
    const n = Number(personas);
    if (!nombre.trim() || !tel.trim() || !Number.isInteger(n) || n < 1) return setError("Completa todos los campos (personas ≥ 1)");
    try {
      await onGuardar({ nombre_cliente: nombre.trim(), telefono_cliente: tel.trim(), cantidad_personas: n });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <input className={input} placeholder="Nombre del cliente" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      <input className={input} placeholder="Teléfono" value={tel} onChange={(e) => setTel(e.target.value)} />
      <input className={input} type="number" min={1} placeholder="Cantidad de personas" value={personas} onChange={(e) => setPersonas(e.target.value)} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className={`${boton} w-full bg-sky-700`}>{textoBoton}</button>
    </form>
  );
}

/* ---------------- HU-05 Ficha ---------------- */
function Ficha({ e, onCerrar, onGuardado }: { e: Espacio; onCerrar: () => void; onGuardado: () => void }) {
  const r = e.reserva;
  return (
    <Modal titulo={`Ficha ${e.nombre_codigo}`} onCerrar={onCerrar}>
      {!r ? (
        <p className="text-sm text-gray-600">Este espacio aún no tiene reservas.</p>
      ) : (
        <>
          <ul className="mb-4 space-y-1 text-sm">
            <li><b>Estado reserva:</b> {r.estado_reserva}</li>
            <li><b>Check-in:</b> {r.fecha_estado_checkin}</li>
            <li><b>Check-out:</b> {r.fecha_estado_checkout || "—"}</li>
            <li><b>Registrado por:</b> {r.registrado_por}</li>
          </ul>
          <FormCliente
            inicial={r}
            textoBoton="Guardar cambios"
            onGuardar={async (d) => { await api.editarReserva(r.id_reserva, d); onGuardado(); }}
          />
        </>
      )}
    </Modal>
  );
}

/* ---------------- HU-06 Nuevo espacio ---------------- */
function NuevoEspacioForm({ onCreado }: { onCreado: () => void }) {
  const [f, setF] = useState({ tipo: "Cabana", nombre_codigo: "", capacidad: "", precio_referencia: "", cantidad_dormitorios: "", duracion_viaje: "", horario_salida: "" });
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: ev.target.value });

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    setError("");
    const datos: NuevoEspacio = {
      tipo: f.tipo as NuevoEspacio["tipo"],
      nombre_codigo: f.nombre_codigo.trim(),
      capacidad: Number(f.capacidad),
      precio_referencia: Number(f.precio_referencia),
      ...(f.tipo === "Cabana"
        ? { cantidad_dormitorios: Number(f.cantidad_dormitorios) }
        : { duracion_viaje: f.duracion_viaje.trim(), horario_salida: f.horario_salida }),
    };
    if (!datos.nombre_codigo || !(datos.capacidad > 0) || !(datos.precio_referencia > 0)) return setError("Completa los campos con valores válidos");
    try {
      await api.crearEspacio(datos);
      onCreado();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <form onSubmit={enviar} className="mb-4 grid gap-2 rounded-lg bg-white p-4 shadow sm:grid-cols-3">
      <select className={input} value={f.tipo} onChange={set("tipo")}>
        <option value="Cabana">Cabaña</option>
        <option value="Paseo">Paseo en lancha</option>
      </select>
      <input className={input} placeholder="Código (ej: CAB-04)" value={f.nombre_codigo} onChange={set("nombre_codigo")} />
      <input className={input} type="number" min={1} placeholder="Capacidad" value={f.capacidad} onChange={set("capacidad")} />
      <input className={input} type="number" min={1} placeholder="Precio referencia" value={f.precio_referencia} onChange={set("precio_referencia")} />
      {f.tipo === "Cabana" ? (
        <input className={input} type="number" min={1} placeholder="Dormitorios" value={f.cantidad_dormitorios} onChange={set("cantidad_dormitorios")} />
      ) : (
        <>
          <input className={input} placeholder="Duración (ej: 1 h)" value={f.duracion_viaje} onChange={set("duracion_viaje")} />
          <input className={input} type="time" value={f.horario_salida} onChange={set("horario_salida")} />
        </>
      )}
      <button className={`${boton} bg-green-600`}>Agregar</button>
      {error && <p className="text-sm text-red-600 sm:col-span-3">{error}</p>}
    </form>
  );
}

/* ---------------- HU-07 Trabajadores (solo Administrador) ---------------- */
function Trabajadores({ yo }: { yo: Usuario }) {
  const vacio = { nombre: "", rut: "", correo: "", rol: "Trabajador", contrasena: "" };
  const [lista, setLista] = useState<Usuario[]>([]);
  const [f, setF] = useState(vacio);
  const [error, setError] = useState("");

  const cargar = useCallback(() => api.usuarios().then(setLista).catch((e) => setError(e.message)), []);
  useEffect(() => { cargar(); }, [cargar]);

  async function accion(fn: () => Promise<unknown>) {
    setError("");
    try {
      await fn();
      await cargar();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }

  async function crear(ev: React.FormEvent) {
    ev.preventDefault();
    if (!f.nombre.trim() || !f.rut.trim() || !f.correo.trim() || !f.contrasena) return setError("Completa todos los campos");
    if (await accion(() => api.crearUsuario({ ...f, rol: f.rol as Usuario["rol"] }))) setF(vacio);
  }

  const set = (k: keyof typeof f) => (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: ev.target.value });

  return (
    <>
      <h2 className="mb-4 text-xl font-semibold">Trabajadores</h2>
      {error && <p className="mb-3 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      <form onSubmit={crear} className="mb-4 grid gap-2 rounded-lg bg-white p-4 shadow sm:grid-cols-3">
        <input className={input} placeholder="Nombre" value={f.nombre} onChange={set("nombre")} />
        <input className={input} placeholder="RUT" value={f.rut} onChange={set("rut")} />
        <input className={input} type="email" placeholder="Correo" value={f.correo} onChange={set("correo")} />
        <select className={input} value={f.rol} onChange={set("rol")}>
          <option>Trabajador</option>
          <option>Administrador</option>
        </select>
        <input className={input} type="password" placeholder="Contraseña inicial (mín. 8)" value={f.contrasena} onChange={set("contrasena")} />
        <button className={`${boton} bg-green-600`}>Crear</button>
      </form>
      <div className="overflow-x-auto rounded-lg bg-white shadow">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-100">
            <tr><th className="p-2">Nombre</th><th className="p-2">RUT</th><th className="p-2">Correo</th><th className="p-2">Rol</th><th className="p-2">Estado</th><th className="p-2"></th></tr>
          </thead>
          <tbody>
            {lista.map((u) => {
              const soyYo = u.id_usuario === yo.id_usuario;
              return (
                <tr key={u.id_usuario} className="border-t">
                  <td className="p-2">{u.nombre}{soyYo && " (tú)"}</td>
                  <td className="p-2">{u.rut}</td>
                  <td className="p-2">{u.correo}</td>
                  <td className="p-2">{u.rol}</td>
                  <td className={`p-2 font-medium ${u.estado === "Activo" ? "text-green-700" : "text-gray-500"}`}>{u.estado}</td>
                  <td className="flex gap-2 p-2">
                    {!soyYo && (
                      <>
                        <button
                          onClick={() => accion(() => api.estadoUsuario(u.id_usuario, u.estado === "Activo" ? "Inactivo" : "Activo"))}
                          className="rounded border px-2 py-1"
                        >
                          {u.estado === "Activo" ? "Desactivar" : "Activar"}
                        </button>
                        <button
                          onClick={() => confirm(`¿Quitar a ${u.nombre}?`) && accion(() => api.eliminarUsuario(u.id_usuario))}
                          className="rounded border border-red-400 px-2 py-1 text-red-700"
                        >
                          Quitar
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------------- Modal simple ---------------- */
function Modal({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4" onClick={onCerrar}>
      <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-lg" onClick={(e) => e.stopPropagation()}>
        <BotonVolver texto="Volver" onClick={onCerrar} className="mb-3" />
        <h3 className="mb-3 text-lg font-semibold">{titulo}</h3>
        {children}
      </div>
    </div>
  );
}
