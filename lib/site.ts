/**
 * Datos del negocio. Es el único archivo que hay que tocar para
 * cambiar el número de WhatsApp, el nombre o el dominio.
 */
export const site = {
  name: "3D Creative Lab",
  /** Número con código de país (591, Bolivia), solo dígitos. */
  whatsapp: "59170445958",
  tiktok: {
    handle: "@creativelab3dmr",
    url: "https://www.tiktok.com/@creativelab3dmr",
  },
  /** Dominio final, para las tarjetas al compartir el enlace. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  description:
    "Modelado e impresión 3D de todo tipo, especialistas en piezas para autos: perillas, rejillas, soportes, clips y engranajes. Envía una foto por WhatsApp y cotiza.",
};

/** Crédito del pie: quién hizo el sitio. */
export const madeBy = {
  name: "Slash",
  url: "https://slash.bo",
  text: "Software, webs y apps a la medida de tu visión",
};

export function waLink(message: string) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}

export const defaultMessage =
  "Hola, quiero cotizar una impresión 3D. Les cuento qué necesito:";
