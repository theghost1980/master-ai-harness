# PROJECT.md — Perfil & Especificación del Proyecto Activo

> **Instrucción para la IA:** Este es el **único archivo específico del proyecto**. Todos los demás archivos del Harness (`CLAUDE.md`, `.agent/rules/`, `skills/`, `hooks/`) son agnósticos y se configuran leyendo este documento.
>
> Copia esta plantilla a la raíz del proyecto como **`PROJECT.md`** y complétala. Mantenla corta, veraz y actualizada: se carga completa en cada sesión.

---

## 1. Identidad del Proyecto
- **Nombre del Proyecto:** `[NOMBRE_DEL_PROYECTO]`
- **Propósito:** `[Breve descripción de 1-2 líneas sobre qué resuelve el producto]`
- **Entorno Local:** Windows 11 · PowerShell · Node.js

## 2. Stack Tecnológico & Herramientas
- **Package Manager:** pnpm
- **Framework Principal:** Next.js 15 (App Router) + TypeScript (`strict: true`)
- **Estilos / UI:** Tailwind CSS
- **Base de Datos / Auth / Storage:** Supabase (PostgreSQL + RLS + Storage)
- **Hosting & Cron:** Vercel
- **Servicios Externos:** `[ej. Gemini Flash API, Resend]`

## 3. Reglas Específicas de Este Proyecto
- **Archivos de Secretos Protegidos:** `.env`, `.env.local`, `.env.production` *(nunca leer ni exponer; usar `.env.example`)*
- **Sistema de Diseño / Tokens (si aplica):**
  - `[ej. Modo Oscuro: #... | Modo Claro: #... | Tipografías: ...]`
  - `[ej. Referencia visual base: ruta/al/prototipo.html]`
- **Convenciones de Negocio / Dominio:**
  - `[ej. Monedas soportadas: USD, EUR, VES]`
  - `[ej. Zona horaria canónica: UTC en DB, America/Caracas en UI]`
  - `[ej. Tablas críticas con RLS obligatorio: profiles, appointments, payment_receipts]`

## 4. Estructura de Carpetas del Proyecto
```text
src/
├── app/            # Routing, layouts, páginas y API routes
├── components/     # UI reutilizable y módulos de dominio
├── lib/            # Clientes externos propios (REST/SDK), helpers y schemas Zod
└── config/         # Constantes públicas, tokens y configuración estática
```

## 5. Estado y Planificación
- **Roadmap activo:** Ver `roadmap.md` en la raíz del repositorio.
