import { useState, useEffect } from 'react';
import { supabaseAdmin } from '../../lib/supabase';

const formatearFecha = (fechaISO) => {
  if (!fechaISO) return '-';
  const [year, month] = fechaISO.split('-');
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `${meses[parseInt(month) - 1]} ${year}`;
};

export default function ConsumoGlobal() {
  const [consumos, setConsumos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroMes, setFiltroMes] = useState('actual');

  useEffect(() => {
    const cargarConsumo = async () => {
      try {
        const ahora = new Date();
        const mesActual = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;

        let query = supabaseAdmin
          .from('consumo_mensual')
          .select('*, negocios(nombre_comercial, plan, telefono_whatsapp)')
          .order('mes_periodo', { ascending: false });

        if (filtroMes === 'actual') {
          query = query.eq('mes_periodo', mesActual);
        }

        const { data, error } = await query;

        if (error) throw error;
        setConsumos(data || []);
      } catch (err) {
        console.error('Error cargando consumo:', err);
      } finally {
        setLoading(false);
      }
    };

    cargarConsumo();
  }, [filtroMes]);

  const totalMensajes = consumos.reduce((acc, c) => acc + (c.mensajes_consumidos || 0), 0);
  const totalLimite = consumos.reduce((acc, c) => acc + (c.limite_mensajes || 0), 0);
  const porcentajeUso = totalLimite > 0 ? Math.round((totalMensajes / totalLimite) * 100) : 0;

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Total Mensajes Consumidos</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">
            {totalMensajes.toLocaleString('es-CO')}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Límite Total</div>
          <div className="text-3xl font-bold text-gray-900 mt-2">
            {totalLimite.toLocaleString('es-CO')}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-sm font-medium text-gray-500">Uso Global</div>
          <div className="text-3xl font-bold mt-2">
            <span className={porcentajeUso > 80 ? 'text-red-600' : 'text-emerald-600'}>
              {porcentajeUso}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
            <div
              className={`h-2 rounded-full ${
                porcentajeUso > 80 ? 'bg-red-600' : 'bg-emerald-600'
              }`}
              style={{ width: `${Math.min(porcentajeUso, 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-4 py-4 border-b border-gray-200 sm:px-6 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Consumo por Negocio</h3>
            <p className="text-sm text-gray-500 mt-1">
              {filtroMes === 'actual' ? 'Mes actual' : 'Todos los meses'}
            </p>
          </div>
          <select
            value={filtroMes}
            onChange={(e) => setFiltroMes(e.target.value)}
            className="text-sm border border-gray-300 rounded-md px-3 py-2"
          >
            <option value="actual">Mes Actual</option>
            <option value="todos">Todos</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Negocio
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Plan
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Período
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Consumidos
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Límite
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Uso
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {consumos.map((consumo) => {
                const negocio = consumo.negocios || {};
                const uso = consumo.limite_mensajes > 0
                  ? Math.round((consumo.mensajes_consumidos / consumo.limite_mensajes) * 100)
                  : 0;

                return (
                  <tr key={consumo.id_consumo} className="hover:bg-gray-50">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {negocio.nombre_comercial || 'Sin nombre'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {negocio.telefono_whatsapp || '-'}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          negocio.plan === 'premium'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {negocio.plan || 'N/A'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatearFecha(consumo.mes_periodo)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                      {consumo.mensajes_consumidos?.toLocaleString('es-CO') || 0}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                      {consumo.limite_mensajes?.toLocaleString('es-CO') || 0}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[100px]">
                          <div
                            className={`h-2 rounded-full ${
                              uso > 80 ? 'bg-red-600' : uso > 50 ? 'bg-yellow-600' : 'bg-emerald-600'
                            }`}
                            style={{ width: `${Math.min(uso, 100)}%` }}
                          ></div>
                        </div>
                        <span className="text-xs font-medium text-gray-600 w-10">
                          {uso}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
