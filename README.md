# AI-Link

**¿Qué pasa entre subir la foto de un producto y recibir el primer mensaje de alguien interesado?**

AI-Link es un proyecto académico en equipo para explorar ese recorrido en un negocio pequeño. Una misma ficha alimenta el inventario, el catálogo público, las respuestas a preguntas y los materiales que el negocio puede compartir. Del otro lado del mostrador, el panel reúne los clics, las consultas y los pedidos.

[Inventario](app/inventory/) · [Tienda](app/store/%5Bid%5D/) · [Panel](app/dashboard/) · [Servicios](lib/services/) · [Esquema SQL](supabase/migrations/)

## Un producto, varias salidas

Imagina una tienda que recibe una colección nueva y tiene que publicar veinte artículos. La [carga por lotes](app/inventory/bulk/page.tsx) separa la subida de cada foto, su análisis y el guardado de la ficha. Desde el inventario, la persona que administra el negocio puede revisar la información del producto.

Luego puede compartir una [página individual](app/p/%5Bslug%5D/page.tsx), agrupar artículos en un [catálogo imprimible](app/catalog/%5Bslug%5D/page.tsx) o reunir la oferta en la tienda. La página individual se compone de [secciones configurables](app/p/%5Bslug%5D/renderSection.tsx). Por ejemplo, una tienda puede dar más espacio a las reseñas y otra destacar el precio y los enlaces de compra.

## Cuando alguien pregunta por el producto

El [webhook de WhatsApp](app/api/whatsapp/webhook/route.ts) identifica el negocio asociado al número receptor. Para responder a un mensaje de texto, consulta el catálogo y recupera hasta diez mensajes anteriores. Así, cuando alguien escribe «¿y cuánto cuesta el otro?», el modelo recibe el contexto de la conversación. La ruta guarda el intercambio y prepara la respuesta para la API de Meta.

El [registro de clics](app/api/track-click/route.ts) conserva el producto y el canal de origen. Una visita, un [contacto interesado](app/leads/page.tsx) y un [pedido](app/pedidos/page.tsx) son señales distintas. La aplicación las presenta por separado.

## Dónde interviene la IA

- **Publicación.** A partir de la ficha se pueden preparar [textos para redes](app/api/generate-post/route.ts) y [guiones de video](app/api/generate-script/route.ts). El [teleprompter](components/Teleprompter.tsx) sirve para leer el guion al grabar.
- **Diagnóstico.** El [informe comercial](app/api/diagnostico-ventas/route.ts) reúne inventario, clics, contactos del periodo y, si existe, el análisis de la zona. El [servicio de caché](lib/services/ai-cache.ts) permite reutilizar informes vigentes y comparar resultados anteriores.
- **Ubicación.** El [análisis de zona](app/api/analisis-zona/route.ts) consulta negocios cercanos según el giro del comercio y conserva el resultado durante siete días.

## Para explorarlo en local

La aplicación usa Next.js, TypeScript y Supabase. Empieza con un negocio ficticio y un solo producto. Abre su ficha pública en otra ventana, prueba un enlace de contacto y revisa qué registra el panel de métricas.

1. Prepara un proyecto de prueba en Supabase y revisa las [migraciones numeradas](supabase/migrations/).
2. Copia [.env.example](.env.example) a `.env.local`. Configura la URL de Supabase, la clave pública, la clave de servicio del servidor y la URL local del sitio. Las variables `NEXT_PUBLIC_` llegan al navegador.
3. Instala las dependencias y arranca el servidor.

```sh
npm ci
npm run dev
```

Las integraciones con proveedores de IA, almacenamiento de imágenes, mapas, correo y WhatsApp requieren configuración propia. Para pagos usa datos de prueba. La [ruta de checkout](app/api/checkout/route.ts) devuelve una respuesta simulada cuando falta la clave de Stripe. Esa respuesta no acredita un cobro.

<details>
<summary>English overview</summary>

AI-Link is a team project for small retailers. A single product record powers a storefront, printable catalogs, customer conversations and marketing drafts. The dashboard keeps clicks, leads and orders distinct. Explore the [product renderer](app/p/%5Bslug%5D/renderSection.tsx), [WhatsApp webhook](app/api/whatsapp/webhook/route.ts) and [report cache](lib/services/ai-cache.ts) to follow the data through the application.

</details>
