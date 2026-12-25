# 3D Creative Lab

Landing de modelado e impresión 3D de piezas automotrices. Next.js, Three.js, GSAP, Lenis y cannon-es.

```bash
npm install
npm run dev
```

## Qué cambiar y dónde

- **WhatsApp, nombre y dominio:** `lib/site.ts`. El número va con código de país y solo dígitos. El dominio también se puede dar con `NEXT_PUBLIC_SITE_URL`.
- **Textos, categorías, materiales y preguntas:** listas al inicio de `app/page.tsx`.
- **Fotos:** `public/fotos/`. Las actuales son de referencia (Unsplash). Al poner las del taller, quitar la frase "Imágenes de referencia del proceso" y el filtro `grayscale` de `app/globals.css` si se quieren a color.
- **Piezas 3D:** `lib/scene/parts.ts`, modeladas por código, sin archivos externos.

## Cómo funciona el 3D

Hay un solo canvas fijo detrás de la página (`lib/scene/stage.ts`). Las secciones `.window` son transparentes y lo dejan ver; las secciones `.curtain` son opacas y pasan por encima. Entre dos `.window` siempre debe haber una sección opaca más alta que la pantalla, para que nunca se vean dos escenas a la vez.
