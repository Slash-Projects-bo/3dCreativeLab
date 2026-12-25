"use client";

import { useState } from "react";
import { waLink } from "@/lib/site";
import { WhatsAppIcon } from "./Logo";

const HAVE = [
  "La pieza rota",
  "Una foto",
  "Medidas o un plano",
  "Un archivo 3D",
  "Solo la idea",
];

/** Arma el mensaje y lo abre en WhatsApp. No guarda ni envía nada por su cuenta. */
export function QuoteForm() {
  const [piece, setPiece] = useState("");
  const [car, setCar] = useState("");
  const [have, setHave] = useState<string[]>([]);

  const message = [
    "Hola, quiero cotizar una impresión 3D.",
    piece.trim() && `Pieza: ${piece.trim()}`,
    car.trim() && `Vehículo: ${car.trim()}`,
    have.length > 0 && `Tengo: ${have.join(", ").toLowerCase()}`,
  ]
    .filter(Boolean)
    .join("\n");

  const toggle = (item: string) =>
    setHave((list) =>
      list.includes(item) ? list.filter((x) => x !== item) : [...list, item],
    );

  return (
    <form
      className="quote"
      onSubmit={(e) => {
        e.preventDefault();
        window.open(waLink(message), "_blank", "noopener,noreferrer");
      }}
    >
      <label className="field">
        <span>¿Qué quieres imprimir?</span>
        <input
          name="pieza"
          required
          autoComplete="off"
          placeholder="Perilla del aire acondicionado"
          value={piece}
          onChange={(e) => setPiece(e.target.value)}
        />
      </label>
      <label className="field">
        <span>Si es para un auto: marca, modelo y año</span>
        <input
          name="vehiculo"
          autoComplete="off"
          placeholder="Toyota Corolla 1998"
          value={car}
          onChange={(e) => setCar(e.target.value)}
        />
      </label>
      <fieldset>
        <legend>¿Qué tienes a mano?</legend>
        <div className="chips">
          {HAVE.map((item) => (
            <label key={item} className="chip">
              <input
                type="checkbox"
                checked={have.includes(item)}
                onChange={() => toggle(item)}
              />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="submit" className="btn btn-ink btn-big">
        <WhatsAppIcon className="icon" />
        Enviar por WhatsApp
      </button>
      <p className="quote-note">
        Se abre WhatsApp con el mensaje escrito. Ahí puedes adjuntar la foto.
      </p>
    </form>
  );
}
