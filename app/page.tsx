"use client";

import { useState } from "react";

interface Espacio {
  id_espacio?: number;
  id?: number;
  id_negocio?: number;
  nombre_codigo: string;
  tipo?: string;
  capacidad: number;
  precio_referencia?: number;
  estado_disponibilidad?: string;
}

interface Reserva {
  id_reserva: number;
  id_espacio: number;
  espacio_codigo?: string;
  id_usuario: number;
  atendido_por?: string;
  nombre_cliente: string;
  telefono_cliente: string;
  cantidad_personas: number;
  fecha_estado_checkin: string;
  fecha_estado_checkout: string;
  estado_reserva: string;
}

interface UsuarioSesion {
  id_usuario: number;
  id_negocio: number;
  nombre: string;
  rut: string;
  correo: string;
  rol: string;
  estado: string;
}

type ModoVista = "entrada" | "visitante" | "tablero";

const API_URL = "http://127.0.0.1:5000";

export default function Home() {
  const [modoVista, setModoVista] = useState<ModoVista>("entrada");
  const [pestanaAuth, setPestanaAuth] = useState<"login" | "registro">("login");

  const [espacios, setEspacios] = useState<Espacio[]>([]);
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [mensajeOk, setMensajeOk] = useState("");
  const [enviandoReserva, setEnviandoReserva] = useState(false);
  const [enviandoEspacio, setEnviandoEspacio] = useState(false);

  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [correoLogin, setCorreoLogin] = useState("");
  const [contrasenaLogin, setContrasenaLogin] = useState("");
  const [enviandoLogin, setEnviandoLogin] = useState(false);

  const [nombreRegistro, setNombreRegistro] = useState("");
  const [rolRegistro, setRolRegistro] = useState<"Administrador" | "Trabajador">("Trabajador");
  const [correoRegistro, setCorreoRegistro] = useState("");
  const [contrasenaRegistro, setContrasenaRegistro] = useState("");

  const [idEspacio, setIdEspacio] = useState("");
  const [idUsuario, setIdUsuario] = useState("1");
  const [nombreCliente, setNombreCliente] = useState("");
  const [telefonoCliente, setTelefonoCliente] = useState("");
  const [cantidadPersonas, setCantidadPersonas] = useState("2");
  const [checkin, setCheckin] = useState("");
  const [checkout, setCheckout] = useState("");

  const [idNegocio, setIdNegocio] = useState("1");
  const [nombreCodigo, setNombreCodigo] = useState("");
  const [tipoEspacio, setTipoEspacio] = useState("cabana");
  const [capacidadEspacio, setCapacidadEspacio] = useState("4");
  const [precioRef, setPrecioRef] = useState("50000");

  const obtenerIdEspacio = (espacio: Espacio) => espacio.id_espacio ?? espacio.id ?? 0;

  const cargarTodo = async () => {
    if (!usuario) {
      setEspacios([]);
      setReservas([]);
      return;
    }

    try {
      setCargando(true);
      setError("");

      const [resEspacios, resReservas] = await Promise.all([
        fetch(`${API_URL}/espacios`),
        fetch(`${API_URL}/reservas`),
      ]);

      if (!resEspacios.ok) throw new Error("No se pudieron obtener los espacios.");
      if (!resReservas.ok) throw new Error("No se pudieron obtener las reservas.");

      const dataEspacios: Espacio[] = await resEspacios.json();
      const dataReservas: Reserva[] = await resReservas.json();

      setEspacios(dataEspacios);
      setReservas(dataReservas);

      if (dataEspacios.length > 0 && !idEspacio) {
        setIdEspacio(String(obtenerIdEspacio(dataEspacios[0])));
      }
    } catch {
      setError("No se pudo conectar con el servidor en este momento.");
    } finally {
      setCargando(false);
    }
  };

  const iniciarSesion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMensajeOk("");

    try {
      setEnviandoLogin(true);
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          correo: correoLogin.trim(),
          contrasena: contrasenaLogin,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Credenciales invalidas");
      }

      const u: UsuarioSesion = data.usuario;
      setUsuario(u);
      setIdUsuario(String(u.id_usuario));
      if (u.id_negocio) {
        setIdNegocio(String(u.id_negocio));
      }
      setContrasenaLogin("");
      setModoVista("tablero");
      setMensajeOk(`Sesión iniciada como ${u.nombre} (${u.rol}).`);

      const [resEspacios, resReservas] = await Promise.all([
        fetch(`${API_URL}/espacios`),
        fetch(`${API_URL}/reservas`),
      ]);
      if (resEspacios.ok) {
        const dataEspacios: Espacio[] = await resEspacios.json();
        setEspacios(dataEspacios);
        if (dataEspacios.length > 0) {
          setIdEspacio(String(obtenerIdEspacio(dataEspacios[0])));
        }
      }
      if (resReservas.ok) {
        const dataReservas: Reserva[] = await resReservas.json();
        setReservas(dataReservas);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Credenciales invalidas");
    } finally {
      setEnviandoLogin(false);
    }
  };

  const manejarRegistro = async (e: React.FormEvent) => {
  e.preventDefault();
  setError("");
  setMensajeOk("");

  const correoLimpio = correoRegistro.trim();

  try {
    const res = await fetch(`${API_URL}/registro`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre: nombreRegistro.trim(),
        rol: rolRegistro,
        correo: correoLimpio,
        contrasena: contrasenaRegistro,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "No se pudo registrar la cuenta");
    }

    setMensajeOk("Cuenta creada correctamente. Ahora puedes iniciar sesión.");
    setNombreRegistro("");
    setCorreoRegistro("");
    setContrasenaRegistro("");
    setPestanaAuth("login");
    setCorreoLogin(correoLimpio);
  } catch (err) {
    setError(err instanceof Error ? err.message : "Error al registrar la cuenta");
  }
};

  const cerrarSesion = () => {
    setUsuario(null);
    setEspacios([]);
    setReservas([]);
    setCorreoLogin("");
    setContrasenaLogin("");
    setModoVista("entrada");
    setPestanaAuth("login");
    setMensajeOk("Sesión cerrada.");
  };

  const crearEspacio = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMensajeOk("");

    try {
      setEnviandoEspacio(true);
      const res = await fetch(`${API_URL}/espacios`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_negocio: Number(idNegocio),
          nombre_codigo: nombreCodigo.trim(),
          tipo: tipoEspacio,
          capacidad: Number(capacidadEspacio),
          precio_referencia: Number(precioRef),
          estado_disponibilidad: "disponible",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo crear el espacio");
      }

      setMensajeOk(`Espacio ${nombreCodigo.trim()} creado.`);
      setNombreCodigo("");
      await cargarTodo();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear espacio");
    } finally {
      setEnviandoEspacio(false);
    }
  };

  const alternarDisponibilidad = async (espacio: Espacio) => {
    const idReal = obtenerIdEspacio(espacio);
    if (!idReal) return;

    const actual = (espacio.estado_disponibilidad || "disponible").toLowerCase();
    const nuevoEstado = actual === "disponible" ? "ocupado" : "disponible";

    setError("");
    setMensajeOk("");

    try {
      const res = await fetch(`${API_URL}/espacios/${idReal}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado_disponibilidad: nuevoEstado }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo actualizar el estado");
      }

      setMensajeOk(`${espacio.nombre_codigo} ahora está ${nuevoEstado}.`);
      await cargarTodo();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cambiar disponibilidad");
    }
  };

  const crearReserva = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMensajeOk("");

    try {
      setEnviandoReserva(true);
      const res = await fetch(`${API_URL}/reservas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_espacio: Number(idEspacio),
          id_usuario: Number(idUsuario),
          nombre_cliente: nombreCliente.trim(),
          telefono_cliente: telefonoCliente.trim(),
          cantidad_personas: Number(cantidadPersonas),
          fecha_estado_checkin: checkin,
          fecha_estado_checkout: checkout,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo crear la reserva");
      }

      setMensajeOk(`Reserva creada para ${nombreCliente.trim()}.`);
      setNombreCliente("");
      setTelefonoCliente("");
      setCheckin("");
      setCheckout("");

      await cargarTodo();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar la reserva");
    } finally {
      setEnviandoReserva(false);
    }
  };

  if (modoVista === "entrada" && !usuario) {
    return (
      <main className="grid min-h-screen text-slate-900 lg:grid-cols-2">
        <section className="flex flex-col justify-between bg-[#0f4c81] p-8 text-white sm:p-12">
          <div className="text-xl font-bold tracking-tight">True-Reserve</div>

          <div className="my-auto max-w-md space-y-4 py-10">
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
              Tus cabañas y paseos, sin libretas ni chats.
            </h1>
            <p className="text-sm text-sky-100 sm:text-base">
              Revisa en segundos qué está disponible, registra a tus clientes y libera espacios con
              un toque.
            </p>
          </div>

          <p className="text-xs text-sky-200">Hecho para negocios turísticos de la costa.</p>
        </section>

        <section className="flex items-center justify-center bg-slate-50 p-6 text-slate-900 sm:p-10">
          <div className="w-full max-w-md space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            {error && (
              <div className="rounded-md border border-red-300 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            {mensajeOk && (
              <div className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-700">
                {mensajeOk}
              </div>
            )}

            {pestanaAuth === "login" ? (
              <form onSubmit={iniciarSesion} className="space-y-4">
                <h2 className="text-2xl font-bold text-slate-900">Iniciar sesión</h2>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Correo</label>
                  <input
                    type="email"
                    value={correoLogin}
                    onChange={(e) => setCorreoLogin(e.target.value)}
                    placeholder="correo@ejemplo.cl"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    value={contrasenaLogin}
                    onChange={(e) => setContrasenaLogin(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={enviandoLogin}
                  className="w-full rounded-md bg-[#0f4c81] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0c3d68] disabled:opacity-50"
                >
                  {enviandoLogin ? "Ingresando..." : "Ingresar"}
                </button>

                <div className="text-center text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setPestanaAuth("registro");
                    }}
                    className="font-medium text-[#0f4c81] hover:underline"
                  >
                    ¿No tienes cuenta? Regístrate
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={manejarRegistro} className="space-y-4">
                <h2 className="text-2xl font-bold text-slate-900">Crear cuenta</h2>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Nombre</label>
                  <input
                    type="text"
                    value={nombreRegistro}
                    onChange={(e) => setNombreRegistro(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Rol</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["Administrador", "Trabajador"] as const).map((rol) => (
                      <button
                        key={rol}
                        type="button"
                        onClick={() => setRolRegistro(rol)}
                        className={`rounded-md border px-3 py-2 text-xs font-medium ${
                          rolRegistro === rol
                            ? "border-[#0f4c81] bg-sky-50 text-[#0f4c81]"
                            : "border-slate-300 bg-white text-slate-700"
                        }`}
                      >
                        {rol}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Correo</label>
                  <input
                    type="email"
                    value={correoRegistro}
                    onChange={(e) => setCorreoRegistro(e.target.value)}
                    placeholder="correo@ejemplo.cl"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    value={contrasenaRegistro}
                    onChange={(e) => setContrasenaRegistro(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-md bg-[#0f4c81] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0c3d68]"
                >
                  Registrarme
                </button>

                <div className="text-center text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setPestanaAuth("login");
                    }}
                    className="font-medium text-[#0f4c81] hover:underline"
                  >
                    ¿Ya tienes cuenta? Inicia sesión
                  </button>
                </div>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setError("");
                setMensajeOk("");
                setEspacios([]);
                setReservas([]);
                setModoVista("visitante");
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Ver disponibilidad como visitante
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 text-slate-800">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-white p-5 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">True-Reserve</h1>
            <p className="text-sm text-slate-500">
              {usuario
                ? `Sesión: ${usuario.nombre} · ${usuario.rol}`
                : "Vista previa de visitante · Acceso limitado"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {usuario ? (
              <>
                <button
                  type="button"
                  onClick={cerrarSesion}
                  className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cerrar sesión
                </button>
                <button
                  type="button"
                  onClick={cargarTodo}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Actualizar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setMensajeOk("");
                  setModoVista("entrada");
                  setPestanaAuth("login");
                }}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Iniciar sesión
              </button>
            )}
          </div>
        </header>

        {cargando && <p className="text-center text-slate-600">Cargando datos...</p>}

        {error && (
          <div className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {mensajeOk && (
          <div className="rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-700">
            {mensajeOk}
          </div>
        )}

        {!usuario ? (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-400">
              Módulo de disponibilidad sin datos en vista de visitante
            </div>
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-400">
              Gestión de espacios disponible al iniciar sesión
            </div>
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-400">
              Registro de reservas disponible al iniciar sesión
            </div>
          </section>
        ) : (
          <>
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Espacios</h2>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {espacios.map((espacio, idx) => {
                  const idReal = obtenerIdEspacio(espacio) || idx;
                  const disponible =
                    (espacio.estado_disponibilidad || "disponible").toLowerCase() === "disponible";

                  return (
                    <div
                      key={idReal}
                      className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            {espacio.tipo || "Espacio"}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              disponible
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {disponible ? "Disponible" : "Ocupado"}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900">
                          {espacio.nombre_codigo}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600">
                          Capacidad: <strong>{espacio.capacidad} personas</strong>
                        </p>
                        {espacio.precio_referencia !== undefined && (
                          <p className="mt-1 text-sm text-slate-600">
                            Precio ref.: <strong>${espacio.precio_referencia}</strong>
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => alternarDisponibilidad(espacio)}
                        className="mt-4 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Marcar como {disponible ? "Ocupado" : "Disponible"}
                      </button>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={crearEspacio}
                className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h3 className="text-base font-bold text-slate-900">Agregar nuevo espacio</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Código</label>
                    <input
                      type="text"
                      value={nombreCodigo}
                      onChange={(e) => setNombreCodigo(e.target.value)}
                      placeholder="Ej: CAB-02"
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Tipo</label>
                    <select
                      value={tipoEspacio}
                      onChange={(e) => setTipoEspacio(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="cabana">Cabaña</option>
                      <option value="paseo">Paseo / Lancha</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Capacidad
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={capacidadEspacio}
                      onChange={(e) => setCapacidadEspacio(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Precio ref.
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={precioRef}
                      onChange={(e) => setPrecioRef(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      ID Negocio
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={idNegocio}
                      onChange={(e) => setIdNegocio(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={enviandoEspacio}
                  className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {enviandoEspacio ? "Creando..." : "Guardar espacio"}
                </button>
              </form>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <form
                onSubmit={crearReserva}
                className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h2 className="text-lg font-bold text-slate-900">Nueva reserva</h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Espacio</label>
                    <select
                      value={idEspacio}
                      onChange={(e) => setIdEspacio(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      required
                    >
                      {espacios.map((esp, i) => {
                        const val = obtenerIdEspacio(esp) || i + 1;
                        return (
                          <option key={val} value={val}>
                            {esp.nombre_codigo} (ID {val})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      ID Usuario (atiende)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={idUsuario}
                      onChange={(e) => setIdUsuario(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Nombre cliente
                    </label>
                    <input
                      type="text"
                      value={nombreCliente}
                      onChange={(e) => setNombreCliente(e.target.value)}
                      placeholder="Ej: Camila Rojas"
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Teléfono cliente
                    </label>
                    <input
                      type="text"
                      value={telefonoCliente}
                      onChange={(e) => setTelefonoCliente(e.target.value)}
                      placeholder="Ej: +56 9 1234 5678"
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Cantidad de personas
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={cantidadPersonas}
                    onChange={(e) => setCantidadPersonas(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Check-in
                    </label>
                    <input
                      type="date"
                      value={checkin}
                      onChange={(e) => setCheckin(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Check-out
                    </label>
                    <input
                      type="date"
                      value={checkout}
                      onChange={(e) => setCheckout(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={enviandoReserva}
                  className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {enviandoReserva ? "Guardando..." : "Crear reserva"}
                </button>
              </form>

              <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                  Reservas registradas ({reservas.length})
                </h2>

                {reservas.length === 0 ? (
                  <p className="text-sm text-slate-500">Aún no hay reservas registradas.</p>
                ) : (
                  <div className="space-y-3">
                    {reservas.map((r) => (
                      <div
                        key={r.id_reserva}
                        className="rounded-md border border-slate-200 p-3 text-sm"
                      >
                        <div className="flex items-center justify-between">
                          <strong>
                            {r.nombre_cliente} — {r.espacio_codigo || `Espacio #${r.id_espacio}`}
                          </strong>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase">
                            {r.estado_reserva}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">
                          Personas: {r.cantidad_personas} · Tel: {r.telefono_cliente}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {r.fecha_estado_checkin} → {r.fecha_estado_checkout}
                          {r.atendido_por ? ` · Atiende: ${r.atendido_por}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}