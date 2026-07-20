import { useState, useEffect } from 'react';
import { supabaseAdmin } from '../../lib/supabase';

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState({
    totalNegocios: 0,
    totalCitas: 0,
    totalEmpleados: 0,
    citasHoy: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargarStats = async () => {
      try {
        const [
          negociosRes,
          citasRes,
          empleadosRes,
          citasHoyRes,
        ] = await Promise.all([
          supabaseAdmin.from('negocios').select('id_negocio', { count: 'exact', head: true }),
          supabaseAdmin.from('citas').select('id_cita', { count: 'exact', head: true }),
          supabaseAdmin.from('empleados').select('id_empleado', { count: 'exact', head: true }),
          supabaseAdmin
            .from('citas')
            .select('id_cita', { count: 'exact', head: true })
            .gte('fecha_hora_inicio', new Date().toISOString())
            .lt('fecha_hora_inicio', new Date(Date.now() + 86400000).toISOString()),
        ]);

        setStats({
          totalNegocios: negociosRes.count || 0,
          totalCitas: citasRes.count || 0,
          totalEmpleados: empleadosRes.count || 0,
          citasHoy: citasHoyRes.count || 0,
        });
      } catch (err) {
        console.error('Error cargando dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    cargarStats();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Negocios Activos</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{stats.totalNegocios}</div>
          <div className="text-xs text-gray-400 mt-1">Clientes del SaaS</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Citas Totales</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{stats.totalCitas.toLocaleString('es-CO')}</div>
          <div className="text-xs text-gray-400 mt-1">Agendadas en el sistema</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Empleados</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{stats.totalEmpleados.toLocaleString('es-CO')}</div>
          <div className="text-xs text-gray-400 mt-1">Profesionales registrados</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Citas Hoy</div>
          <div className="text-3xl font-bold text-blue-600 mt-2">{stats.citasHoy}</div>
          <div className="text-xs text-gray-400 mt-1">Programadas para hoy</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Bienvenido al Panel de Superadministración</h3>
        <p className="text-sm text-gray-600">
          Desde aquí puedes monitorear todos los negocios, gestionar planes, revisar el consumo de mensajes
          y supervisar el estado general del SaaS. Usa las pestañas superiores para navegar por los diferentes
          módulos de administración.
        </p>
      </div>
    </div>
  );
}
