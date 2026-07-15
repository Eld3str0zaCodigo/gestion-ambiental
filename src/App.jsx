  import React, { useState, useEffect } from 'react';
  import axios from 'axios';

  const API_URL = 'http://localhost:8000/api/';

  export default function App() {
    const [campañas, setCampañas] = useState([]);
    const [actividades, setActividades] = useState([]);
    const [proximas, setProximas] = useState([]);

    // Estado para el formulario (Sirve para Crear y Editar)
    const [nuevaActividad, setNuevaActividad] = useState({
      campaña: '',
      nombre: '',
      descripcion: '',
      fecha_programada: '',
    });
    const [foto, setFoto] = useState(null);
    const [error, setError] = useState('');

    // ID de la actividad que estamos editando
    const [idEditando, setIdEditando] = useState(null);

    useEffect(() => {
      cargarDatos();
    }, []);

    const cargarDatos = async () => {
      try {
        const resCampanias = await axios.get(`${API_URL}campanias/`);
        const resActividades = await axios.get(`${API_URL}actividades/`);

        setCampañas(resCampanias.data);
        setActividades(resActividades.data);

        // --- FUNCIONALIDAD DIFERENCIADORA: ACTIVIDADES PRÓXIMAS ---
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0); // Normalizar a medianoche

        const filtradas = resActividades.data
          .filter(act => {
            const fechaAct = new Date(act.fecha_programada);
            return fechaAct >= hoy; // Solo acepta fechas de hoy en adelante
          })
          .sort((a, b) => new Date(a.fecha_programada) - new Date(b.fecha_programada));

        setProximas(filtradas);
      } catch (err) {
        console.error("Error al cargar datos de la API", err);
      }
    };

    const handleInputChange = (e) => {
      setNuevaActividad({ ...nuevaActividad, [e.target.name]: e.target.value });
    };

    // Activa el modo edición cargando los datos actuales en el formulario
    const prepararEdicion = (actividad) => {
      setIdEditando(actividad.id);

      // Convierte el formato de fecha de Django al input local (YYYY-MM-DDTHH:MM)
      const fechaFormateada = actividad.fecha_programada ? actividad.fecha_programada.substring(0, 16) : '';

      setNuevaActividad({
        campaña: actividad.campaña,
        nombre: actividad.nombre,
        descripcion: actividad.descripcion || '',
        fecha_programada: fechaFormateada,
      });
      setFoto(null); // Reseteamos el selector de archivo
      setError('');
    };

    const cancelarEdicion = () => {
      setIdEditando(null);
      setNuevaActividad({ campaña: '', nombre: '', descripcion: '', fecha_programada: '' });
      setFoto(null);
      setError('');
    };

    const handleFormSubmit = async (e) => {
      e.preventDefault();
      setError('');

      if (!nuevaActividad.campaña || !nuevaActividad.nombre || !nuevaActividad.fecha_programada) {
        setError('Por favor, rellena todos los campos obligatorios (*).');
        return;
      }

      const formData = new FormData();
      formData.append('campaña', nuevaActividad.campaña);
      formData.append('nombre', nuevaActividad.nombre);
      formData.append('descripcion', nuevaActividad.descripcion);
      formData.append('fecha_programada', nuevaActividad.fecha_programada);

      // Solo añadimos la foto si el usuario seleccionó un archivo nuevo
      if (foto) {
        formData.append('evidencia_foto', foto);
      }

      try {
        if (idEditando) {
          // --- CRUD: UPDATE (Actualizar) ---
          await axios.put(`${API_URL}actividades/${idEditando}/`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
        } else {
          // --- CRUD: CREATE (Crear) ---
          if (!foto) {
            setError('La evidencia fotográfica es obligatoria para registrar una nueva actividad.');
            return;
          }
          await axios.post(`${API_URL}actividades/`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
        }

        cancelarEdicion();
        cargarDatos();
      } catch (err) {
        setError(err.response?.data ? JSON.stringify(err.response.data) : 'Error al procesar la actividad');
      }
    };

    return (
      <div className="min-h-screen bg-gray-100 p-6 text-gray-800">
        <header className="mb-8 border-b border-gray-200 pb-4">
          <h1 className="text-3xl font-black text-emerald-700">Sistema de Gestión Ambiental</h1>
          <p className="text-sm text-gray-500">MODELO C - Panel de Control & Campañas</p>
        </header>

        {/* --- TABLERO DE ACTIVIDADES PRÓXIMAS --- */}
        <section className="mb-10">
          <h2 className="text-xl font-bold text-gray-700 mb-4 flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-amber-500 animate-pulse"></span>
            Tablero de Actividades Próximas
          </h2>

          {proximas.length === 0 ? (
            <div className="bg-white p-5 rounded-xl shadow-sm border text-gray-500">
              No hay actividades próximas programadas.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {proximas.map(act => (
                <div key={act.id} className="bg-white p-5 rounded-xl shadow-sm border border-l-4 border-l-emerald-500">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-1 rounded">
                    {campañas.find(c => c.id === act.campaña)?.nombre || 'Campaña'}
                  </span>
                  <h3 className="font-bold text-lg mt-2 text-gray-900">{act.nombre}</h3>
                  <p className="text-gray-600 text-sm my-1">{act.descripcion || 'Sin descripción.'}</p>
                  <div className="mt-4 pt-3 border-t text-xs text-gray-500 flex justify-between items-center">
                    <span>📅 {new Date(act.fecha_programada).toLocaleDateString()}</span>
                    <span>⏰ {new Date(act.fecha_programada).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  {act.evidencia_foto && (
                    <div className="mt-3 overflow-hidden rounded-lg border bg-gray-50">
                      <img
                        src={act.evidencia_foto.startsWith('http') ? act.evidencia_foto : `http://localhost:8000${act.evidencia_foto}`}
                        alt="Evidencia"
                        className="w-full h-32 object-cover"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* --- FORMULARIO CRUD & LISTADO --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* --- FORMULARIO (CREAR O EDITAR) --- */}
          <div className="bg-white p-6 rounded-xl shadow-sm border h-fit">
            <h2 className="text-lg font-bold mb-4 text-gray-900">
              {idEditando ? '✏️ Editar Actividad' : 'Registrar Actividad'}
            </h2>
            {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">{error}</div>}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Campaña Relacionada *</label>
                <select
                  name="campaña"
                  value={nuevaActividad.campaña}
                  onChange={handleInputChange}
                  className="w-full p-2.5 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="">Seleccione una campaña</option>
                  {campañas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Nombre de la Actividad *</label>
                <input
                  type="text"
                  name="nombre"
                  value={nuevaActividad.nombre}
                  onChange={handleInputChange}
                  className="w-full p-2.5 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Descripción</label>
                <textarea
                  name="descripcion"
                  value={nuevaActividad.descripcion}
                  onChange={handleInputChange}
                  className="w-full p-2.5 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Fecha Programada *</label>
                <input
                  type="datetime-local"
                  name="fecha_programada"
                  value={nuevaActividad.fecha_programada}
                  onChange={handleInputChange}
                  className="w-full p-2.5 border rounded-lg bg-gray-50 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Evidencia Fotográfica (Imagen)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFoto(e.target.files[0])}
                  className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700"
                />
                {idEditando && <p className="text-xs text-gray-400 mt-1">Deja este campo vacío si no deseas cambiar la foto actual.</p>}
              </div>

              <div className="flex gap-2">
                <button type="submit" className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-colors shadow-sm">
                  {idEditando ? 'Guardar Cambios' : 'Guardar Actividad'}
                </button>
                {idEditando && (
                  <button type="button" onClick={cancelarEdicion} className="px-4 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold rounded-lg transition-colors">
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* --- TABLA HISTORIAL (READ & DELETE) --- */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border">
            <h2 className="text-lg font-bold mb-4 text-gray-900">Historial Total de Actividades</h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm text-gray-500">
                <thead className="bg-gray-50 text-xs font-bold uppercase text-gray-700">
                  <tr>
                    <th className="px-4 py-3">Actividad</th>
                    <th className="px-4 py-3">Campaña</th>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {actividades.map(act => (
                    <tr key={act.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-semibold text-gray-950">{act.nombre}</td>
                      <td className="px-4 py-3">{campañas.find(c => c.id === act.campaña)?.nombre || 'N/A'}</td>
                      <td className="px-4 py-3">{new Date(act.fecha_programada).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-center space-x-3">
                        <button
                          onClick={() => prepararEdicion(act)}
                          className="text-blue-600 hover:text-blue-900 font-semibold"
                        >
                          Editar
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm("¿Seguro que deseas eliminar esta actividad?")) {
                              await axios.delete(`${API_URL}actividades/${act.id}/`);
                              if (idEditando === act.id) cancelarEdicion();
                              cargarDatos();
                            }
                          }}
                          className="text-red-600 hover:text-red-900 font-semibold"
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>
    );
  }