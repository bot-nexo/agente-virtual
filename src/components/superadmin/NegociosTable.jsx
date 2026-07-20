import { useState, useEffect } from 'react';
import { supabaseAdmin } from '../../lib/supabase';

const PLANES = {
  basico: { label: 'Básico', color: 'bg-gray-100 text-gray-800', precio: '$59.000' },
  premium: { label: 'Premium', color: 'bg-blue-100 text-blue-800', precio: '$119.000' },
};

const ESTADOS = {
  ACTIVO: { label: 'Activo', color: 'bg-emerald-100 text-emerald-800' },
  VENCIDO_GRACIA: { label: 'En Gracia', color: 'bg-yellow-100 text-yellow-800' },
  SUSPENDIDO: { label: 'Suspendido', color: 'bg-red-100 text-red-800' },
};

const formatearFecha = (fechaISO) => {
  if (!fechaISO) return '-';
  return new Date(fechaISO).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function NegociosTable() {
  const [negocios, setNegocios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  const cargarNegocios = async () => {
    try {
      const { data, error } = await supabaseAdmin
        .from('negocios')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNegocios(data || []);
    } catch (err) {
      console.error('Error cargando negocios:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarNegocios();

    const channel = supabaseAdmin
      .channel('superadmin-negocios')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'negocios' }, () => {
        cargarNegocios();
      })
      .subscribe();
  }, []);

  const actualizarNegocio = async (id_negocio, campos) => {
    try {
      const { error } = await supabaseAdmin
        .from('negocios')
        .update(campos)
        .eq('id_negocio', id_negocio);

      if (error) throw error;
      setEditingId(null);
      cargarNegocios();
    } catch (err) {
      console.error('Error actualizando negocio:', err);
      alert('Error al actualizar');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-4 py-4 border-b border-gray-200 sm:px-6">
        <h2 className="text-lg font-semibold text-gray-900">Negocios Registrados</h2>
        <p className="text-sm text-gray-500 mt-1">{negocios.length} negocios en total</p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Negocio
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Plan
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Estado
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                WhatsApp
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Último Pago
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {negocios.map((negocio) => (
              <tr key={negocio.id_negocio} className="hover:bg-gray-50">
                <td className="px-4 py-4 whitespace-nowrap">
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      {negocio.nombre_comercial}
                    </div>
                    <div className="text-xs text-gray-500 font-mono">
                      {negocio.id_negocio.slice(0, 8)}...
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  {editingId === negocio.id_negocio ? (
                    <select
                      value={editForm.plan || negocio.plan}
                      onChange={(e) =>
                        setEditForm({ ...editForm, plan: e.target.value })
                      }
                      className="text-sm border border-gray-300 rounded-md px-2 py-1"
                    >
                      <option value="basico">Básico</option>
                      <option value="premium">Premium</option>
                    </select>
                  ) : (
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        PLANES[negocio.plan]?.color || 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {PLANES[negocio.plan]?.label || negocio.plan}
                    </span>
                  )}
                </td>
                <td className="px-4 py-4 whitespace-nowrap">
                  {editingId === negocio.id_negocio ? (
                    <select
                      value={editForm.estado_suscripcion || negocio.estado_suscripcion}
                      onChange={(e) =>
                        setEditForm({ ...editForm, estado_suscripcion: e.target.value })
                      }
                      className="text-sm border border-gray-300 rounded-md px-2 py-1"
                    >
                      <option value="ACTIVO">Activo</option>
                      <option value="VENCIDO_GRACIA">En Gracia</option>
                      <option value="SUSPENDIDO">Suspendido</option>
                    </select>
                  ) : (
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        ESTADOS[negocio.estado_suscripcion]?.color || 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {ESTADOS[negocio.estado_suscripcion]?.label || negocio.estado_suscripcion}
                    </span>
                  )}
                </td>
                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                  {negocio.telefono_whatsapp || '-'}
                </td>
                <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600">
                  {formatearFecha(negocio.fecha_pago)}
                </td>
                <td className="px-4 py-4 whitespace-nowrap text-right text-sm">
                  {editingId === negocio.id_negocio ? (
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() =>
                          actualizarNegocio(negocio.id_negocio, editForm)
                        }
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Guardar
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="text-gray-500 hover:text-gray-700 font-medium"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingId(negocio.id_negocio);
                        setEditForm({
                          plan: negocio.plan,
                          estado_suscripcion: negocio.estado_suscripcion,
                        });
                      }}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      Editar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
