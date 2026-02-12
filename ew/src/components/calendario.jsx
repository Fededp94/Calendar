import "./calendario.css";
import { useMemo, useState } from "react";
import { addMonths, subMonths, format, getDaysInMonth } from "date-fns";
import { it } from "date-fns/locale";

export default function Calendario() {
  const [meseVisualizzato, setMeseVisualizzato] = useState(new Date());

  const meseCorrente = format(meseVisualizzato, "MMMM yyyy", { locale: it });

  function vaiAlMesePrecedente() {
    setMeseVisualizzato((prev) => subMonths(prev, 1));
  }

  function vaiAlMeseSuccessivo() {
    setMeseVisualizzato((prev) => addMonths(prev, 1));
  }

  function gestisciClickCella(cella) {
    if (cella.tipo === "giorno") {
      console.log(
        "Hai cliccato il giorno:",
        cella.numero,
        "del mese:",
        meseCorrente
      );
    }
  }

  const celleCalendario = useMemo(() => {
    const numeroGiorni = getDaysInMonth(meseVisualizzato);

    const celle = [
      { tipo: "logo" },
      { tipo: "logo_spazio" },
      { tipo: "logo_spazio" },
    ];

    for (let giorno = 1; giorno <= numeroGiorni; giorno++) {
      celle.push({ tipo: "giorno", numero: giorno, testo: "" });
    }

    // Completa l’ultima riga per avere sempre righe complete da 7 colonne
    while (celle.length % 7 !== 0) {
      celle.push({ tipo: "vuoto" });
    }

    return celle;
  }, [meseVisualizzato]);

  return (
    <div className="pagina">
      <div className="barra-navigazione">
        <button
          className="freccia"
          onClick={vaiAlMesePrecedente}
          type="button"
          aria-label="Mese precedente">
          ‹
        </button>

        <button
          className="freccia"
          onClick={vaiAlMeseSuccessivo}
          type="button"
          aria-label="Mese successivo">
          ›
        </button>
      </div>

      <div className="griglia">
        {celleCalendario.map((cella, indice) => {
          if (cella.tipo === "vuoto") {
            return <div key={indice} className="cella cella--vuota" />;
          }

          if (cella.tipo === "logo" || cella.tipo === "logo_spazio") {
            return (
              <div
                key={indice}
                className={`cella cella--logo ${
                  cella.tipo === "logo_spazio" ? "cella--logoSpazio" : ""
                }`}>
                {cella.tipo === "logo" && (
                  <div className="logo">
                    <div className="logo-testo">{meseCorrente}</div>
                  </div>
                )}
              </div>
            );
          }

          // giorno
          return (
            <button
              key={indice}
              className="cella cella--giorno"
              onClick={() => gestisciClickCella(cella)}
              type="button">
              <div className="giorno-numero">{cella.numero}</div>
              {/* per ora testo vuoto; più avanti ci mettiamo evento + emoji */}
              {cella.testo ? (
                <div className="giorno-testo">{cella.testo}</div>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
