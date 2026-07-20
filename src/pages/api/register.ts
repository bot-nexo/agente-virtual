import { supabaseAdmin } from '../../lib/supabase';

export const POST = async ({ request }: { request: Request }) => {
  try {
    const { nombreComercial, telefonoWhatsapp, email, password } = await request.json();

    if (!nombreComercial || !telefonoWhatsapp || !email || !password) {
      return new Response(
        JSON.stringify({ error: 'Todos los campos son requeridos' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (password.length < 6) {
      return new Response(
        JSON.stringify({ error: 'La contraseña debe tener al menos 6 caracteres' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {},
    });

    if (authError) {
      return new Response(
        JSON.stringify({ error: authError.message }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const userId = authData.user.id;

    const { data: negocioData, error: negocioError } = await supabaseAdmin
      .from('negocios')
      .insert({
        nombre_comercial: nombreComercial,
        telefono_whatsapp: telefonoWhatsapp,
        plan: 'basico',
        estado_suscripcion: 'ACTIVO',
        fecha_pago: new Date().toISOString(),
        prompt_personalidad: 'Eres un asistente amable y profesional que agenda citas.',
      })
      .select('id_negocio')
      .single();

    if (negocioError) {
      await supabaseAdmin.from('negocios').delete().eq('id_negocio', negocioData.data.id_negocio);
    }

    const idNegocio = negocioData.id_negocio;

    await supabaseAdmin.auth.admin.updateUserById(userId, {
      user_metadata: { idNegocio },
    });

    await supabaseAdmin
      .from('consumo_mensual')
      .insert({
        id_negocio: idNegocio,
        mensajes_consumidos: 0,
        limite_mensajes: 600,
      });

    return new Response(
      JSON.stringify({ success: true, idNegocio }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Error interno del servidor' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
