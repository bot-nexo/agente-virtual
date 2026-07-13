# ARQUITECTURA.md

# Arquitectura General

Cliente

↓

WhatsApp

↓

Evolution API

↓

n8n (Cerebro del sistema)

↓

Google Calendar
(Fuente oficial de disponibilidad)

↓

Google Sheets
(CRM e historial)

↓

OpenAI
(Capa conversacional)

↓

Respuesta al cliente

---

## Principios

1. La IA nunca toma decisiones.

2. n8n controla toda la lógica.

3. Google Calendar es la única fuente de verdad para la agenda.

4. Google Sheets almacena clientes y reservas.

5. Cada módulo será independiente.

---

## Módulos futuros

* Agenda
* Servicios
* Clientes
* Recordatorios
* Cancelaciones
* Reagendamientos
* Promociones
* Reportes
