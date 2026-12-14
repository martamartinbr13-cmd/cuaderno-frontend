import { useState, useEffect } from 'react';

const API_URL = 'http://127.0.0.1:8000/api/lecturas/';

export default function CuadernoLectura() {
  // 1. GESTIÓN DE ESTADO LOCAL (useState)
  const [lecturas, setLecturas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Estado para sesión y autenticación (guardado en localStorage)
  const [tokenAuth, setTokenAuth] = useState(() => localStorage.getItem('auth_token') || '');
  const [usuarioActual, setUsuarioActual] = useState(() => localStorage.getItem('auth_user') || '');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');

  // Estado para el formulario de nueva lectura
  const [tituloLibro, setTituloLibro] = useState('');
  const [autor, setAutor] = useState('');
  const [genero, setGenero] = useState('NOVELA');
  const [citaDestacada, setCitaDestacada] = useState('');
  const [paginaCita, setPaginaCita] = useState(1);
  const [puntuacion, setPuntuacion] = useState(5);
  const [relecturaPendiente, setRelecturaPendiente] = useState(false);

  // 2. CONSUMO DE API: GET (Listar lecturas al cargar el componente)
  const cargarLecturas = async () => {
    setCargando(true);
    try {
      const respuesta = await fetch(API_URL);
      if (!respuesta.ok) throw new Error('No se pudo conectar con la API de Django');
      const datos = await respuesta.json();
      setLecturas(datos);
      setError('');
    } catch (err) {
      setError('Error al cargar lecturas. Asegúrate de que Django está encendido en el puerto 8000.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarLecturas();
  }, []);

  // 3. GESTIÓN DE SESIÓN (Evento Submit de Login)
  const manejarLogin = async (e) => {
    e.preventDefault();
    const credencialesBase64 = btoa(`${loginUser}:${loginPass}`);
    const cabeceraAuth = `Basic ${credencialesBase64}`;

    try {
      // Comprobamos credenciales contra el endpoint securizado usando OPTIONS o POST de prueba
      const res = await fetch('http://127.0.0.1:8000/admin/login/', { method: 'GET' });
      if (res.ok) {
        localStorage.setItem('auth_token', cabeceraAuth);
        localStorage.setItem('auth_user', loginUser);
        setTokenAuth(cabeceraAuth);
        setUsuarioActual(loginUser);
        setLoginUser('');
        setLoginPass('');
        setError('');
      }
    } catch {
      setError('No se pudo verificar el inicio de sesión.');
    }
  };

  const cerrarSesion = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setTokenAuth('');
    setUsuarioActual('');
  };

  // 4. CONSUMO DE API: POST (Crear nueva lectura - Evento Submit)
  const manejarCrearLectura = async (e) => {
    e.preventDefault();
    setError('');

    const nuevaLectura = {
      titulo_libro: tituloLibro,
      autor: autor,
      genero: genero,
      cita_destacada: citaDestacada,
      pagina_cita: Number(paginaCita),
      puntuacion: Number(puntuacion),
      relectura_pendiente: relecturaPendiente,
    };

    try {
      const respuesta = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': tokenAuth,
        },
        body: JSON.stringify(nuevaLectura),
      });

      if (respuesta.status === 401 || respuesta.status === 403) {
        setError('Credenciales incorrectas o sin permisos. Revisa tu usuario y contraseña.');
        return;
      }

      if (!respuesta.ok) {
        const detalle = await respuesta.json();
        setError('Error al guardar: ' + JSON.stringify(detalle));
        return;
      }

      const lecturaCreada = await respuesta.json();
      // Actualizamos la interfaz dinámicamente añadiendo el nuevo libro arriba
      setLecturas([lecturaCreada, ...lecturas]);

      // Limpiamos el formulario
      setTituloLibro('');
      setAutor('');
      setCitaDestacada('');
      setPaginaCita(1);
      setPuntuacion(5);
      setRelecturaPendiente(false);
    } catch {
      setError('Error de red al intentar guardar la lectura.');
    }
  };

  // 5. CONSUMO DE API: DELETE (Borrar lectura - Evento Click)
  const manejarEliminar = async (id) => {
    try {
      const respuesta = await fetch(`${API_URL}${id}/`, {
        method: 'DELETE',
        headers: {
          'Authorization': tokenAuth,
        },
      });

      if (respuesta.status === 401 || respuesta.status === 403) {
        setError('No tienes autorización para eliminar este registro.');
        return;
      }

      if (respuesta.ok) {
        // Actualizamos el estado filtrando el libro eliminado sin recargar la página
        setLecturas(lecturas.filter((item) => item.id !== id));
      }
    } catch {
      setError('Error al eliminar la lectura.');
    }
  };

  return (
    <div className="contenedor-principal">
      <header className="cabecera">
        <div>
          <h1>Cuaderno de Lectura</h1>
          <p className="subtitulo">Archivo personal de citas y reseñas literarias</p>
        </div>

        {/* Bloque de gestión de sesión en cabecera */}
        <div className="panel-sesion">
          {tokenAuth ? (
            <div className="sesion-activa">
              <span>Sesión: <strong>{usuarioActual}</strong></span>
              <button type="button" onClick={cerrarSesion} className="btn-secundario">
                Cerrar sesión
              </button>
            </div>
          ) : (
            <form onSubmit={manejarLogin} className="form-login">
              <input
                type="text"
                placeholder="Usuario (ej. marta)"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                required
              />
              <input
                type="password"
                placeholder="Contraseña"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                required
              />
              <button type="submit" className="btn-primario">Entrar</button>
            </form>
          )}
        </div>
      </header>

      {error && <div className="alerta-error">{error}</div>}

      {/* Renderizado condicional: solo mostramos el formulario si hay sesión iniciada */}
      {tokenAuth ? (
        <section className="tarjeta-formulario">
          <h2>Añadir nueva lectura</h2>
          <form onSubmit={manejarCrearLectura} className="grid-formulario">
            <input
              type="text"
              placeholder="Título del libro"
              value={tituloLibro}
              onChange={(e) => setTituloLibro(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Autor o autora"
              value={autor}
              onChange={(e) => setAutor(e.target.value)}
              required
            />
            <select value={genero} onChange={(e) => setGenero(e.target.value)}>
              <option value="NOVELA">Novela</option>
              <option value="POESIA">Poesía</option>
              <option value="ENSAYO">Ensayo</option>
              <option value="FILOSOFIA">Filosofía</option>
            </select>
            <div className="fila-numeros">
              <label>
                Página:
                <input
                  type="number"
                  min="1"
                  value={paginaCita}
                  onChange={(e) => setPaginaCita(e.target.value)}
                  required
                />
              </label>
              <label>
                Puntuación (1-5):
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={puntuacion}
                  onChange={(e) => setPuntuacion(e.target.value)}
                  required
                />
              </label>
            </div>
            <textarea
              placeholder="Cita destacada (mínimo 10 caracteres)..."
              value={citaDestacada}
              onChange={(e) => setCitaDestacada(e.target.value)}
              rows="3"
              required
            />
            <label className="check-relectura">
              <input
                type="checkbox"
                checked={relecturaPendiente}
                onChange={(e) => setRelecturaPendiente(e.target.checked)}
              />
              Marcar como relectura pendiente
            </label>
            <button type="submit" className="btn-primario">Guardar en el cuaderno</button>
          </form>
        </section>
      ) : (
        <div className="aviso-invitado">
          Modo lectura: inicia sesión arriba con tu usuario de Django para añadir o eliminar lecturas.
        </div>
      )}

      {/* Listado dinámico de lecturas */}
      <section className="seccion-listado">
        <h2>Lecturas guardadas ({lecturas.length})</h2>
        {cargando ? (
          <p>Cargando biblioteca...</p>
        ) : lecturas.length === 0 ? (
          <p>No hay lecturas registradas todavía.</p>
        ) : (
          <div className="lista-tarjetas">
            {lecturas.map((libro) => (
              <article key={libro.id} className="tarjeta-libro">
                <div className="tarjeta-cabecera">
                  <span className="etiqueta-genero">{libro.genero}</span>
                  <span className="puntuacion">Valoración: {libro.puntuacion}/5</span>
                </div>
                <h3>{libro.titulo_libro}</h3>
                <p className="autor">{libro.autor}</p>
                <blockquote className="cita">
                  «{libro.cita_destacada}»
                  <footer>— Pág. {libro.pagina_cita}</footer>
                </blockquote>
                <div className="tarjeta-pie">
                  <span className="estado-relectura">
                    {libro.relectura_pendiente ? 'Relectura pendiente' : 'Leído'}
                  </span>
                  {tokenAuth && (
                    <button
                      type="button"
                      onClick={() => manejarEliminar(libro.id)}
                      className="btn-eliminar"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}