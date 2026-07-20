import { useState, useEffect } from 'react';
import { supabaseAdmin } from '../../lib/supabase';

export default function PlanesManager() {
  const [estadisticas, setEstadisticas] = useState({
    basico: 0,
    premium: 0,
    activos: 0,
    suspendidos: 0,
    enGracia: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cargarEstadisticas = async () => {
      try {
        const { data, error } = await supabaseAdmin
          .from('negocios')
          .select('plan, estado_suscripcion');

        if (error) throw error;

        const stats = data.reduce(
          (acc, negocio) => {
            acc[negocio.plan] = (acc[negocio.plan] || 0) + 1;
            if (negocio.estado_suscripcion === 'ACTIVO') acc.activos++;
            else if (negocio.estado_suscripcion === 'SUSPENDIDO') acc.suspendidos++;
            else if (negocio.estado_suscripcion === 'VENCIDO_GRACIA') acc.enGracia++;
            return acc;
          },
          { basico: 0, premium: 0, activos: 0, suspendidos: 0, enGracia: 0 }
        );

        setEstadisticas(stats);
      } catch (err) {
        console.error('Error cargando estadísticas:', err);
      } finally {
        setLoading(false);
      }
    };

    cargarEstadisticas();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const totalNegocios = estadisticas.basico + estadisticas.premium;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Total Negocios</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{totalNegocios}</div>
          <div className="text-xs text-gray-400 mt-1">Registrados en el SaaS</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Plan Básico</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">{estadisticas.basico}</div>
          <div className="text-xs text-gray-400 mt-1">$59.000 COP/mes</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Plan Premium</div>
          <div className="text-3xl font-bold text-blue-600 mt-2">{estadisticas.premium}</div>
          <div className="text-xs text-gray-400 mt-1">$119.000 COP/mes</div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Ingreso Mensual Estimado</div>
          <div className="text-3xl font-bold text-emerald-600 mt-2">
            ${(estadisticas.basico * 59000 + estadisticas.premium * 119000).toLocaleString('es-CO')}
          </div>
          <div className="text-xs text-gray-400 mt-1">COP</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Estado de Suscripciones</h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-emerald-50 rounded-lg">
            <div className="text-2xl font-bold text-emerald-700">{estadisticas.activos}</div>
            <div className="text-sm text-emerald-600 mt-1">Activos</div>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <div className="text-2xl font-bold text-yellow-700">{estadisticas.enGracia}</div>
            <div className="text-sm text-yellow-600 mt-1">En Gracia</div>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <div className="text-2xl font-bold text-red-700">{estadisticas.suspendidos}</div>
            <div className="text-sm text-red-600 mt-1">Suspendidos</div>
          </div>
        </div>
      </div>
    </div>
  );
}
