import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const ESTADOS = {
  confirmada: { label: 'Confirmada', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  cancelada_por_cliente: { label: 'Cancelada por cliente', color: 'bg-red-100 text-red-800 border-red-200' },
  cancelada_por_barbero: { label: 'Cancelada por barbero', color: 'bg-orange-100 text-orange-800 border-orange-200' },
  pendiente_reagenda: { label: 'Pendiente reagenda', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  ia_pausada: { label: 'IA Pausada', color: 'bg-gray-100 text-gray-800 border-gray-200' },
};

const formatearFecha = (fechaISO) => {
  const fecha = new Date(fechaISO);
  return fecha.toLocaleDateString('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

const formatearHora = (fechaISO) => {
  const fecha = new Date(fechaISO);
  return fecha.toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const agruparPorFecha = (citas) => {
  const grupos = {};
  const ordenado = [...citas].sort(
    (a, b) => new Date(a.fecha_hora_inicio).getTime() - new Date(b.fecha_hora_inicio).getTime()
  );

  for (const cita of ordenado) {
    const clave = formatearFecha(cita.fecha_hora_inicio);
    if (!grupos[clave]) grupos[clave] = [];
    grupos[clave].push(cita);
  }

  return grupos;
};

export default function CalendarView({ idNegocio }) {
  const [citas, setCitas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtro, setFiltro] = useState('hoy');

  const cargarCitas = useCallback(async () => {
    try {
      setError(null);
      const ahora = new Date();
      const finHoy = new Date(ahora);
      finHoy.setHours(23, 59, 59, 999);

      const finSemana = new Date(ahora);
      finSemana.setDate(finSemana.getDate() + 7);
      finSemana.setHours(23, 59, 59, 999);

      let query = supabase
        .from('citas')
        .select('*')
        .eq('id_negocio', idNegocio)
        .order('fecha_hora_inicio', { ascending: true });

      if (filtro === 'hoy') {
        query = query.gte('fecha_hora_inicio', ahora.toISOString()).lte('fecha_hora_inicio', finHoy.toISOString());
      } else if (filtro === 'semana') {
        query = query.gte('fecha_hora_inicio', ahora.toISOString()).lte('fecha_hora_inicio', finSemana.toISOString());
      }

      const { data, error } = await query;

      if (error) throw error;
      setCitas(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error cargando citas');
    } finally {
      setLoading(false);
    }
  }, [idNegocio, filtro]);

  useEffect(() => {
    cargarCitas();

    const channel = supabase
      .channel(`citas-${idNegocio}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'citas',
          filter: `id_negocio=eq.${idNegocio}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setCitas((prev) => [...prev, payload.new]);
          } else if (payload.eventType === 'UPDATE') {
            setCitas((prev) =>
              prev.map((c) => (c.id_cita === payload.new.id_cita ? payload.new : c))
            );
          } else if (payload.eventType === 'DELETE') {
            setCitas((prev) => prev.filter((c) => c.id_cita !== payload.old.id_cita));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [idNegocio, cargarCitas]);

  const grupos = agruparPorFecha(citas);

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="flex gap-2 mb-4">
        {['hoy', 'semana', 'todas'].map((opcion) => (
          <button
            key={opcion}
            onClick={() => {
              setFiltro(opcion);
              setLoading(true);
            }}
            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
              filtro === opcion
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-200 active:bg-gray-50'
            }`}
          >
            {opcion === 'hoy' && 'Hoy'}
            {opcion === 'semana' && 'Semana'}
            {opcion === 'todas' && 'Todas'}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
          {error}
        </div>
      )}

      {!loading && !error && Object.keys(grupos).length === 0 && (
        <div className="text-center py-8 text-gray-500 text-sm">
          No hay citas para mostrar
        </div>
      )}

      <div className="space-y-4">
        {Object.entries(grupos).map(([fecha, citasDelDia]) => (
          <div key={fecha}>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
              {fecha}
            </h3>
            <div className="space-y-2">
              {citasDelDia.map((cita) => (
                <div
                  key={cita.id_cita}
                  className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm active:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-gray-900">
                        {formatearHora(cita.fecha_hora_inicio)}
                      </span>
                      <span className="text-xs text-gray-500">
                        - {formatearHora(cita.fecha_hora_fin)}
                      </span>
                    </div>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border ${
                        ESTADOS[cita.estado]?.color || 'bg-gray-100 text-gray-800 border-gray-200'
                      }`}
                    >
                      {ESTADOS[cita.estado]?.label || cita.estado}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-gray-800 mt-1">
                    {cita.nombre_cliente}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {cita.telefono_cliente}
                  </p>
                  {cita.origen && (
                    <span className="inline-block mt-2 text-xs text-gray-400 bg-gray-50 px-2 py-0.5 rounded">
                      {cita.origen === 'whatsapp' ? 'WhatsApp' : cita.origen === 'web' ? 'Web' : 'App'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
