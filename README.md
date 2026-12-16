# AI-Link

**Proyecto académico · Next.js, TypeScript y Supabase · Edición pública para estudio**

Panel para gestionar inventario, publicar catálogos y dar seguimiento a clientes potenciales. Incluye propuestas de contenido y análisis de ventas generados con ayuda de modelos de lenguaje.

[Servicios](lib/services) · [Rutas de la API](app/api) · [Migraciones](supabase/migrations)

Esta edición reúne trabajo de varios colaboradores. El historial original se conserva por separado.

## Uso local

Copia `.env.example` como `.env.local` y completa las variables de las funciones que vas a usar. Configura un proyecto aislado de Supabase. Las integraciones de IA, mapas, mensajería y pagos requieren cuentas específicas. Usa datos ficticios y el modo de prueba de cada proveedor. Esta muestra permite revisar el código sin acceso a la infraestructura original.

Las variables con prefijo NEXT_PUBLIC_ llegan al navegador. Usa únicamente claves públicas con restricciones de dominio para los mapas.

```sh
npm ci
npm run dev
```
