
-- ============================================================
-- Script SQL: SaaS Secretaría Virtual (Multi-Tenant)
-- Tablas: negocios, servicios, empleados, citas, consumo_mensual
-- RLS habilitado + Políticas de acceso seguro
-- ============================================================

-- ============================================================
-- 1. EXTENSIONES NECESARIAS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- 2. TABLA: negocios
-- ============================================================
CREATE TABLE IF NOT EXISTS public.negocios (
    id_negocio UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre_comercial VARCHAR(255) NOT NULL,
    telefono_whatsapp VARCHAR(50) UNIQUE,
    plan VARCHAR(50) DEFAULT 'basico' CHECK (plan IN ('basico', 'premium')),
    estado_suscripcion VARCHAR(50) DEFAULT 'ACTIVO' CHECK (estado_suscripcion IN ('ACTIVO', 'VENCIDO_GRACIA', 'SUSPENDIDO')),
    fecha_pago TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    prompt_personalidad TEXT NOT NULL DEFAULT 'Eres un asistente amable y profesional que agenda citas.',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================
-- 3. TABLA: servicios
-- ============================================================
CREATE TABLE IF NOT EXISTS public.servicios (
    id_servicio UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_negocio UUID NOT NULL REFERENCES public.negocios(id_negocio) ON DELETE CASCADE,
    nombre VARCHAR(255) NOT NULL,
    duracion_minutos INT NOT NULL CHECK (duracion_minutos > 0),
    precio NUMERIC NOT NULL CHECK (precio >= 0),
    id_empleado UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================
-- 4. TABLA: empleados
-- ============================================================
CREATE TABLE IF NOT EXISTS public.empleados (
    id_empleado UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_negocio UUID NOT NULL REFERENCES public.negocios(id_negocio) ON DELETE CASCADE,
    nombre VARCHAR(255) NOT NULL,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================
-- 5. TABLA: citas
-- ============================================================
CREATE TABLE IF NOT EXISTS public.citas (
    id_cita UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_negocio UUID NOT NULL REFERENCES public.negocios(id_negocio) ON DELETE CASCADE,
    id_empleado UUID REFERENCES public.empleados(id_empleado) ON DELETE SET NULL,
    nombre_cliente VARCHAR(255) NOT NULL,
    telefono_cliente VARCHAR(50) NOT NULL,
    fecha_hora_inicio TIMESTAMP WITH TIME ZONE NOT NULL,
    fecha_hora_fin TIMESTAMP WITH TIME ZONE NOT NULL,
    estado VARCHAR(50) DEFAULT 'confirmada' CHECK (estado IN ('confirmada', 'cancelada_por_cliente', 'cancelada_por_barbero', 'pendiente_reagenda', 'ia_pausada')),
    origen VARCHAR(50) DEFAULT 'whatsapp' CHECK (origen IN ('whatsapp', 'web', 'app')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    CONSTRAINT chk_fecha_fin CHECK (fecha_hora_fin > fecha_hora_inicio)
);

-- ============================================================
-- 6. TABLA: consumo_mensual
-- ============================================================
CREATE TABLE IF NOT EXISTS public.consumo_mensual (
    id_consumo UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_negocio UUID NOT NULL REFERENCES public.negocios(id_negocio) ON DELETE CASCADE,
    mensajes_consumidos INT DEFAULT 0 CHECK (mensajes_consumidos >= 0),
    limite_mensajes INT DEFAULT 600 CHECK (limite_mensajes > 0),
    mes_periodo DATE NOT NULL DEFAULT date_trunc('month', now())::date,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    CONSTRAINT uq_negocio_mes UNIQUE (id_negocio, mes_periodo)
);

-- ============================================================
-- 7. ÍNDICES PARA RENDIMIENTO
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_servicios_negocio ON public.servicios(id_negocio);
CREATE INDEX IF NOT EXISTS idx_empleados_negocio ON public.empleados(id_negocio);
CREATE INDEX IF NOT EXISTS idx_citas_negocio ON public.citas(id_negocio);
CREATE INDEX IF NOT EXISTS idx_citas_empleado ON public.citas(id_empleado);
CREATE INDEX IF NOT EXISTS idx_citas_fecha ON public.citas(fecha_hora_inicio);
CREATE INDEX IF NOT EXISTS idx_consumo_negocio ON public.consumo_mensual(id_negocio);

-- ============================================================
-- 8. HABILITAR RLS EN TODAS LAS TABLAS
-- ============================================================
ALTER TABLE public.negocios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empleados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consumo_mensual ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 9. FUNCIÓN AUXILIAR: Obtener id_negocio del usuario autenticado
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_negocio_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
    SELECT COALESCE(
        (SELECT (raw_user_meta_data->>'id_negocio')::UUID 
         FROM auth.users 
         WHERE id = auth.uid()),
        '00000000-0000-0000-0000-000000000000'::uuid
    );
$$;

-- ============================================================
-- 10. POLÍTICAS RLS: negocios
-- ============================================================
-- Usuario autenticado: ve solo su propio negocio
CREATE POLICY "negocios_select_own" ON public.negocios
    FOR SELECT USING (id_negocio = public.get_negocio_id());

-- Usuario autenticado: puede actualizar solo su propio negocio
CREATE POLICY "negocios_update_own" ON public.negocios
    FOR UPDATE USING (id_negocio = public.get_negocio_id());

-- Service role: acceso total (para n8n y backend)
CREATE POLICY "negocios_service_role_all" ON public.negocios
    FOR ALL TO service_role USING (true);

-- ============================================================
-- 11. POLÍTICAS RLS: servicios
-- ============================================================
-- Usuario autenticado: ve servicios de su negocio
CREATE POLICY "servicios_select_own" ON public.servicios
    FOR SELECT USING (id_negocio = public.get_negocio_id());

-- Usuario autenticado: inserta en su negocio
CREATE POLICY "servicios_insert_own" ON public.servicios
    FOR INSERT WITH CHECK (id_negocio = public.get_negocio_id());

-- Usuario autenticado: actualiza servicios de su negocio
CREATE POLICY "servicios_update_own" ON public.servicios
    FOR UPDATE USING (id_negocio = public.get_negocio_id());

-- Usuario autenticado: elimina servicios de su negocio
CREATE POLICY "servicios_delete_own" ON public.servicios
    FOR DELETE USING (id_negocio = public.get_negocio_id());

-- Service role: acceso total
CREATE POLICY "servicios_service_role_all" ON public.servicios
    FOR ALL TO service_role USING (true);

-- ============================================================
-- 12. POLÍTICAS RLS: empleados
-- ============================================================
-- Usuario autenticado: ve empleados de su negocio
CREATE POLICY "empleados_select_own" ON public.empleados
    FOR SELECT USING (id_negocio = public.get_negocio_id());

-- Usuario autenticado: inserta empleados en su negocio
CREATE POLICY "empleados_insert_own" ON public.empleados
    FOR INSERT WITH CHECK (id_negocio = public.get_negocio_id());

-- Usuario autenticado: actualiza empleados de su negocio
CREATE POLICY "empleados_update_own" ON public.empleados
    FOR UPDATE USING (id_negocio = public.get_negocio_id());

-- Usuario autenticado: elimina empleados de su negocio
CREATE POLICY "empleados_delete_own" ON public.empleados
    FOR DELETE USING (id_negocio = public.get_negocio_id());

-- Service role: acceso total
CREATE POLICY "empleados_service_role_all" ON public.empleados
    FOR ALL TO service_role USING (true);

-- ============================================================
-- 13. POLÍTICAS RLS: citas
-- ============================================================
-- Usuario autenticado: ve citas de su negocio
CREATE POLICY "citas_select_own" ON public.citas
    FOR SELECT USING (id_negocio = public.get_negocio_id());

-- Usuario autenticado: inserta citas en su negocio
CREATE POLICY "citas_insert_own" ON public.citas
    FOR INSERT WITH CHECK (id_negocio = public.get_negocio_id());

-- Usuario autenticado: actualiza citas de su negocio
CREATE POLICY "citas_update_own" ON public.citas
    FOR UPDATE USING (id_negocio = public.get_negocio_id());

-- Usuario autenticado: elimina citas de su negocio
CREATE POLICY "citas_delete_own" ON public.citas
    FOR DELETE USING (id_negocio = public.get_negocio_id());

-- Service role: acceso total
CREATE POLICY "citas_service_role_all" ON public.citas
    FOR ALL TO service_role USING (true);

-- ============================================================
-- 14. POLÍTICAS RLS: consumo_mensual
-- ============================================================
-- Usuario autenticado: ve su consumo mensual
CREATE POLICY "consumo_select_own" ON public.consumo_mensual
    FOR SELECT USING (id_negocio = public.get_negocio_id());

-- Usuario autenticado: actualiza su consumo (n8n backend)
CREATE POLICY "consumo_update_own" ON public.consumo_mensual
    FOR UPDATE USING (id_negocio = public.get_negocio_id());

-- Usuario autenticado: inserta registros de consumo para su negocio
CREATE POLICY "consumo_insert_own" ON public.consumo_mensual
    FOR INSERT WITH CHECK (id_negocio = public.get_negocio_id());

-- Service role: acceso total
CREATE POLICY "consumo_service_role_all" ON public.consumo_mensual
    FOR ALL TO service_role USING (true);

-- ============================================================
-- 15. TRIGGER: Actualizar updated_at automáticamente
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_negocios_updated_at BEFORE UPDATE ON public.negocios
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_servicios_updated_at BEFORE UPDATE ON public.servicios
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_empleados_updated_at BEFORE UPDATE ON public.empleados
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_citas_updated_at BEFORE UPDATE ON public.citas
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_consumo_updated_at BEFORE UPDATE ON public.consumo_mensual
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 16. DATOS SEMILLA (OPCIONAL - Para testing)
-- ============================================================
-- INSERT INTO public.negocios (nombre_comercial, telefono_whatsapp, plan, prompt_personalidad)
-- VALUES ('Barbería Demo', '+573001234567', 'premium', 'Eres un asistente para barbería.');
```