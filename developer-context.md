# Contexto de Desarrollo: SaaS de Asistentes Virtuales por IA (Call Center)

## 🏢 1. Descripción General del Proyecto
Este proyecto es un SaaS Multi-Tenant que automatiza el agendamiento, cancelación y gestión de citas en tiempo real para negocios del sector belleza y bienestar (barberías, spas, centros de estética) mediante Inteligencia Artificial integrada con WhatsApp.

El sistema debe ser sumamente rápido, seguro, resistente a cortes de internet locales y diseñado bajo un enfoque mobile-first (para celulares).

---

## 🛠️ 2. Stack Tecnológico Unificado
- **Frontend (PWA):** Astro + React + Tailwind CSS (Desplegado en Vercel/Netlify).
- **Backend & DB:** Supabase (PostgreSQL) con Supabase Realtime WebSockets para el calendario en vivo y Supabase Auth para la autenticación segura.
- **Seguridad DB:** Políticas de Row Level Security (RLS) aplicadas estrictamente en todas las tablas bajo la columna `id_negocio`.
- **Motor de Orquestación:** n8n (Desplegado en Railway) encargado de recibir webhooks de WhatsApp, procesar lógica con OpenAI y escribir en Supabase.
- **Motor de IA:** OpenAI API (`gpt-4o-mini`) con temperatura baja (0.2).
- **Integración WhatsApp:** Evolution API (conexión por escaneo de QR).

---

## 💾 3. Esquema de Base de Datos (Supabase / PostgreSQL)

Cada tabla está gobernada y aislada por el campo `id_negocio` (UUID).

```sql
-- Tabla de Negocios (Tenants)
CREATE TABLE negocios (
    id_negocio UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre_comercial VARCHAR(255) NOT NULL,
    telefono_whatsapp VARCHAR(50) UNIQUE,
    plan VARCHAR(50) DEFAULT 'basico', -- 'basico' o 'premium'
    estado_suscripcion VARCHAR(50) DEFAULT 'ACTIVO', -- 'ACTIVO', 'VENCIDO_GRACIA', 'SUSPENDIDO'
    fecha_pago TIMESTAMP WITH TIME ZONE NOT NULL,
    prompt_personalidad TEXT NOT NULL
);

-- Tabla de Servicios
CREATE TABLE servicios (
    id_servicio UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_negocio UUID REFERENCES negocios(id_negocio) ON DELETE CASCADE,
    nombre VARCHAR(255) NOT NULL,
    duracion_minutos INT NOT NULL,
    precio NUMERIC NOT NULL,
    id_empleado UUID -- Opcional, para asociar a un profesional específico
);

-- Tabla de Empleados (Profesionales - Solo Plan Premium)
CREATE TABLE empleados (
    id_empleado UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_negocio UUID REFERENCES negocios(id_negocio) ON DELETE CASCADE,
    nombre VARCHAR(255) NOT NULL,
    activo BOOLEAN DEFAULT TRUE
);

-- Tabla de Citas (Agendamientos)
CREATE TABLE citas (
    id_cita UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_negocio UUID REFERENCES negocios(id_negocio) ON DELETE CASCADE,
    id_empleado UUID REFERENCES empleados(id_empleado) ON DELETE SET NULL,
    nombre_cliente VARCHAR(255) NOT NULL,
    telefono_cliente VARCHAR(50) NOT NULL,
    fecha_hora_inicio TIMESTAMP WITH TIME ZONE NOT NULL,
    fecha_hora_fin TIMESTAMP WITH TIME ZONE NOT NULL,
    estado VARCHAR(50) DEFAULT 'confirmada' -- 'confirmada', 'cancelada_por_cliente', 'cancelada_por_barbero', 'pendiente_reagenda'
);

-- Tabla de Consumo Mensual (Límites de IA)
CREATE TABLE consumo_mensual (
    id_consumo UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_negocio UUID REFERENCES negocios(id_negocio) ON DELETE CASCADE,
    mensajes_consumidos INT DEFAULT 0,
    limite_mensajes INT DEFAULT 600 -- 600 para básico, 1800 para premium
);
```
---

## 🧠4.Reglas de Negocio Críticas para el Copiloto
A. Gestión de Planes y Cobro
Plan Básico ($59.000 COP): Límite estricto de 600 mensajes consumidos/mes. 1 sola agenda/empleado.

Plan Premium ($119.000 COP): Límite de 1.800 mensajes consumidos/mes. Soporte multi-agenda (cruces y segmentación inteligente de barberos/profesionales). Alertas automatizadas de reprogramación.

Recargas de Emergencia ($19.900 COP): Suma 400 mensajes a la bolsa de consumo actual. No se dividen por barbero; son globales por negocio.

B. Lógica de Mensaje Consumido
1 Mensaje Consumido = 1 interacción de ida y vuelta procesada por la IA (Mensaje de cliente + Respuesta generada por OpenAI). No se cobra por conversaciones enteras ni por mensajes fijos del sistema (como alertas de suspensión).

C. Filtro de Intervención del Dueño (fromMe)
Para evitar bucles infinitos, si el webhook de WhatsApp detecta que un mensaje fue enviado desde el celular del dueño (fromMe = true):

n8n marca el chat en Supabase como IA_Pausada = true con vigencia de 30 minutos.

Detiene el procesamiento de la IA para ese chat inmediatamente (costo $0).

D. Traspaso a Humano (Solicitud de Asesor)
Si la IA detecta que el cliente quiere hablar con una persona, se activa la etiqueta [SOLICITA_HUMANO]:

n8n cambia el estado del chat en Supabase a IA_Pausada = true indefinidamente.

Se envía una notificación push al dueño y el chat parpadea en rojo en su PWA como "Por Atender".

E. Resiliencia ante caídas de Internet (Modo Offline en la PWA)
El frontend en Astro/React debe sincronizar constantemente las citas del día actual y siguiente en el navegador usando IndexedDB o LocalStorage.

Si el navegador detecta que no hay internet (navigator.onLine === false), la app entra en Modo Lectura: muestra las citas cacheadas pero desactiva/bloquea la creación manual de citas para evitar sobreescritura o cruces con el bot de WhatsApp que sigue operando de forma normal en la nube.
---

## 🎯5.Instrucciones para el Copiloto de IA
Cuando te pida código o ayuda en este proyecto, tú debes:

Asegurar que cada consulta, inserción o edición a la base de datos incluya obligatoriamente el filtro de id_negocio para cumplir con las políticas RLS Multi-Tenant.

Diseñar el código frontend (React/Astro/Tailwind) con enfoque mobile-first (para pantallas táctiles y celulares).

Asegurar que las interfaces de usuario utilicen el estado en tiempo real (Supabase WebSockets) para actualizar agendas de forma fluida.

Escribir código limpio, modular, utilizando TypeScript por defecto para evitar errores de tipo en tiempo de compilación.