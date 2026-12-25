import Image from "next/image";
import { Experience } from "@/components/Experience";
import { Logo, TikTokIcon, WhatsAppIcon } from "@/components/Logo";
import { QuoteForm } from "@/components/QuoteForm";
import { defaultMessage, madeBy, site, waLink } from "@/lib/site";
import engranajes from "@/public/fotos/engranajes-impresos.jpg";
import calibrador from "@/public/fotos/medicion-calibrador.jpg";
import aro from "@/public/fotos/aro-dentado.jpg";
import celosia from "@/public/fotos/celosia.jpg";
import impresoras from "@/public/fotos/fila-de-impresoras.jpg";
import cama from "@/public/fotos/piezas-en-cama.jpg";
import cabezal from "@/public/fotos/cabezal.jpg";

const steps = [
  {
    title: "Medimos",
    text: "Tomamos las medidas de la pieza original. Si está rota, reconstruimos lo que falta.",
  },
  {
    title: "Modelamos",
    text: "La dibujamos en 3D con sus encajes, agujeros y espesores. La ves antes de fabricarla.",
  },
  {
    title: "Imprimimos",
    text: "Sale capa por capa, con el relleno y el material que pide su trabajo en el auto.",
  },
  {
    title: "Montas",
    text: "Limpiamos la pieza, revisamos el encaje y queda lista para instalar.",
  },
];

const pieces: { name: string; img: string; text: string; message?: string }[] = [
  { name: "Interior", img: "interior", text: "Perillas, rejillas de aire, pomos, biseles y tapas" },
  { name: "Clips y grapas", img: "clips", text: "Seguros de tapizado, guías y topes que se rompen al desmontar" },
  { name: "Soportes", img: "soportes", text: "Bases para sensores, relojes, pantallas y faros auxiliares" },
  { name: "Ductos", img: "ductos", text: "Codos, tomas de aire y adaptadores a tu medida" },
  { name: "Engranajes", img: "engranajes", text: "Elevavidrios, espejos, odómetros y mecanismos pequeños" },
  { name: "Prototipos", img: "prototipos", text: "Tu idea en la mano antes de mandarla a producción" },
  {
    name: "Y todo lo demás",
    img: "otras",
    text: "Decoración, figuras, maquetas, regalos y repuestos para la casa",
    message: "Hola, quiero cotizar una impresión 3D que no es de auto. Les cuento qué necesito:",
  },
];

const ventParts = [
  { name: "Perilla", text: "Abre y cierra el paso" },
  { name: "Bisel", text: "Lo que se ve en el tablero" },
  { name: "Aspas", text: "Lo primero que se quiebra" },
  { name: "Anillo", text: "Deja girar el conjunto" },
  { name: "Carcasa", text: "Se fija detrás del tablero" },
];

const shots = [
  { src: calibrador, alt: "Manos midiendo una pieza con un calibrador digital", caption: "Medida con calibrador", w: "wide" },
  { src: aro, alt: "Aro dentado gris recién impreso bajo el cabezal", caption: "Aro dentado, recién impreso", w: "tall" },
  { src: cama, alt: "Impresora 3D terminando dos piezas alargadas", caption: "Dos piezas en la misma cama", w: "wide" },
  { src: celosia, alt: "Placa con relleno en rombos sobre la cama de impresión", caption: "Así se ve el relleno por dentro", w: "wide" },
  { src: cabezal, alt: "Cabezal de impresión sobre una pieza blanca con ventanas", caption: "Pared fina con ventanas", w: "mid" },
  { src: impresoras, alt: "Fila de impresoras 3D trabajando sobre un banco", caption: "Varias unidades en paralelo", w: "wide" },
];

/** Temperaturas orientativas de ablandamiento. Confirmar con el proveedor de filamento. */
const materials = [
  { name: "PLA", max: 55, use: "Maquetas, prototipos y pruebas de encaje" },
  { name: "PETG", max: 75, use: "Interior a la sombra, soportes y tapas" },
  { name: "ASA", max: 95, use: "Tablero y exterior: resiste sol y lluvia" },
  { name: "Nailon con fibra", max: 150, use: "Engranajes y zonas cercanas al motor" },
];
const SCALE = 160;
const DASHBOARD = 80;

const faq = [
  {
    q: "¿Imprimen cosas que no son de auto?",
    a: "Sí, de todo: decoración, figuras, maquetas, prototipos y repuestos para la casa. Lo automotriz es la especialidad, no el límite.",
  },
  {
    q: "¿Qué necesito para cotizar?",
    a: "Una foto de la pieza y la marca, el modelo y el año del auto. Si puedes, pon una regla o una moneda al lado para ver el tamaño.",
  },
  {
    q: "Mi pieza está rota o incompleta. ¿Sirve?",
    a: "Sí. Junta los pedazos que tengas: con ellos se reconstruye la forma original. También ayuda la pieza gemela del otro lado del auto.",
  },
  {
    q: "¿Hacen una sola unidad?",
    a: "Sí, una sola. La impresión 3D no necesita moldes, así que puedes pedir una pieza o varias iguales.",
  },
  {
    q: "¿Aguanta el calor del auto?",
    a: "Depende del material, y por eso preguntamos dónde va. Para un tablero al sol usamos plásticos que no se deforman a esa temperatura.",
  },
  {
    q: "¿Qué piezas no se pueden imprimir?",
    a: "Las que sostienen tu seguridad: frenos, dirección, suspensión y cinturones. Para esas busca siempre un repuesto certificado.",
  },
];

export default function Home() {
  return (
    <>
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <Experience />

      <header className="header" data-header data-on="ink">
        <a href="#inicio" className="brand" aria-label={`${site.name}, ir al inicio`}>
          <Logo className="brand-mark" />
          <span>{site.name}</span>
        </a>
        <nav aria-label="Secciones">
          <a href="#proceso">Proceso</a>
          <a href="#piezas">Piezas</a>
          <a href="#taller">Taller</a>
          <a href="#materiales">Materiales</a>
        </nav>
        <a className="btn btn-green header-cta" href={waLink(defaultMessage)} target="_blank" rel="noopener noreferrer" data-magnet>
          <WhatsAppIcon className="icon" />
          Cotizar
        </a>
      </header>

      <main id="contenido">
        <section id="inicio" className="hero window" data-surface="ink">
          <div className="hero-copy" data-hero-copy>
            <h1 data-hero-title>La pieza que ya no venden, la imprimimos</h1>
            <div className="hero-foot">
              <p data-hero-item>
                Modelado e impresión 3D de todo tipo, con especialidad en piezas
                de auto. Mándanos una foto y te decimos si se puede fabricar.
              </p>
              <div className="hero-actions" data-hero-item>
                <a className="btn btn-green btn-big" href={waLink(defaultMessage)} target="_blank" rel="noopener noreferrer" data-magnet>
                  <WhatsAppIcon className="icon" />
                  Cotizar por WhatsApp
                </a>
                <a className="link" href="#proceso">
                  Ver cómo se hace
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="curtain paper manifest" data-surface="paper">
          <p className="manifest-text" data-manifest>
            Una perilla partida. Un clip que nadie importa. Un soporte que el
            concesionario solo vende con el tablero entero. Los medimos, los
            dibujamos y los imprimimos para que tu auto vuelva a estar completo.
          </p>
          <figure className="reel" data-reel>
            <Image
              src={engranajes}
              alt="Engranajes, turbinas y un diferencial impresos en 3D"
              sizes="100vw"
              placeholder="blur"
            />
          </figure>
        </section>

        <section id="proceso" className="process window" data-surface="ink">
          <div className="sticky process-grid">
            <h2>De pieza rota a pieza nueva</h2>
            <ol className="steps">
              {steps.map((s, i) => (
                <li key={s.title} data-step data-active={i === 0 ? "" : undefined}>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
            <div className="layers" aria-hidden="true">
              <div className="layers-track">
                <span data-layer-bar />
              </div>
              <p>
                Capa <b data-layer>0</b> de 240
              </p>
            </div>
          </div>
        </section>

        <section id="piezas" className="curtain graphite pieces" data-surface="graphite">
          <div className="pieces-head">
            <h2 data-title>Si cabe en tu mano, probablemente se imprime</h2>
            <p>Elige lo más parecido a lo tuyo y te abrimos el chat con el mensaje listo.</p>
          </div>
          <ul>
            {pieces.map((p) => (
              <li key={p.name} data-row>
                <a
                  href={waLink(p.message ?? `Hola, quiero cotizar una pieza de la categoría ${p.name}. Les mando una foto.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="piece-name">{p.name}</span>
                  <span className="piece-text">{p.text}</span>
                  <Image src={`/piezas/${p.img}.webp`} alt="" width={440} height={440} sizes="220px" />
                  <span className="piece-cta">
                    <WhatsAppIcon className="icon" />
                    Cotizar
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="despiece" className="vent window" data-surface="concrete">
          <div className="sticky">
            <div className="vent-copy">
              <h2>No cambies todo el conjunto por una sola pieza</h2>
              <p>
                Una rejilla de aire son cinco piezas. Si se rompió la verde,
                hacemos la verde.
              </p>
            </div>
            <ul className="vent-labels">
              {ventParts.map((v, i) => (
                <li key={v.name} data-vent-label data-side={i % 2 === 0 ? "up" : "down"}>
                  <div>
                    <b>{v.name}</b>
                    <span>{v.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="taller" className="curtain ink shop" data-surface="ink">
          <div className="shop-pin" data-strip-pin>
            <div className="strip" data-strip>
              <div className="strip-intro">
                <h2>Del calibrador a la cama de impresión</h2>
                <p>Imágenes de referencia del proceso.</p>
              </div>
              {shots.map((s) => (
                <figure key={s.caption} className={`shot shot-${s.w}`} data-shot>
                  <div>
                    <Image src={s.src} alt={s.alt} sizes="(min-width: 900px) 55vw, 82vw" placeholder="blur" />
                  </div>
                  <figcaption>{s.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="materiales" className="paper materials" data-surface="paper">
          <div className="materials-head">
            <h2 data-title>Un tablero al sol deforma el plástico equivocado</h2>
            <p>Por eso preguntamos dónde va la pieza antes de elegir el material.</p>
          </div>
          <div className="heat" data-heat-table style={{ "--mark": DASHBOARD / SCALE } as React.CSSProperties}>
            <p className="heat-mark">
              <span>Tablero al sol, unos {DASHBOARD} °C</span>
            </p>
            <ul>
              {materials.map((m) => (
                <li key={m.name}>
                  <div className="heat-info">
                    <h3>{m.name}</h3>
                    <p>{m.use}</p>
                  </div>
                  <div className="heat-bar">
                    <span
                      data-heat
                      className={m.max > DASHBOARD ? "ok" : ""}
                      style={{ width: `${(m.max / SCALE) * 100}%` }}
                    />
                    <b style={{ left: `${(m.max / SCALE) * 100}%` }}>{m.max} °C</b>
                  </div>
                </li>
              ))}
            </ul>
            <p className="heat-note">
              Temperatura aproximada a la que empieza a ablandarse. También
              trabajamos TPU, flexible como goma, para topes y juntas.
            </p>
          </div>

          <div className="faq">
            <h2 data-title>Antes de escribirnos</h2>
            <div>
              {faq.map((f) => (
                <details key={f.q} name="faq">
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="contacto" className="contact window" data-surface="green">
          <div className="contact-copy">
            <h2>Cuéntanos qué necesitas</h2>
            <QuoteForm />
          </div>
        </section>
      </main>

      <footer className="footer" data-surface="ink">
        <Logo className="footer-mark" />
        <p>
          <b>{site.name}</b>
          <br />
          Modelado e impresión 3D, especialistas en piezas de auto
        </p>
        <a
          className="social"
          href={site.tiktok.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`TikTok de ${site.name}, ${site.tiktok.handle}`}
        >
          <TikTokIcon className="icon" />
          {site.tiktok.handle}
        </a>
        <a className="footer-top" href="#inicio">
          Volver arriba
        </a>
        <a className="credit" href={madeBy.url} target="_blank" rel="noopener">
          <span>Sitio hecho por</span>
          <Image src="/slash-logo.svg" alt={madeBy.name} width={140} height={32} />
          <span className="credit-text">{madeBy.text}</span>
        </a>
      </footer>

      <a
        className="float"
        data-float
        href={waLink(defaultMessage)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Cotizar por WhatsApp"
      >
        <WhatsAppIcon className="icon" />
      </a>
    </>
  );
}
