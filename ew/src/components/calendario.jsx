import "./calendario.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { addMonths, subMonths, format, getDaysInMonth } from "date-fns";
import { it } from "date-fns/locale";
import EmojiPicker from "emoji-picker-react";

const CHIAVE_STORAGE = "ew_impegni_v1";

function creaChiaveData(meseVisualizzato, numeroGiorno) {
  return format(
    new Date(
      meseVisualizzato.getFullYear(),
      meseVisualizzato.getMonth(),
      numeroGiorno,
    ),
    "yyyy-MM-dd",
  );
}

function caricaImpegni() {
  try {
    const raw = localStorage.getItem(CHIAVE_STORAGE);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function salvaImpegni(impegni) {
  localStorage.setItem(CHIAVE_STORAGE, JSON.stringify(impegni));
}

export default function Calendario() {
  const [meseVisualizzato, setMeseVisualizzato] = useState(new Date());
  const [impegniPerGiorno, setImpegniPerGiorno] = useState(() =>
    caricaImpegni(),
  );

  // modal
  const [modalAperta, setModalAperta] = useState(false);
  const [giornoSelezionato, setGiornoSelezionato] = useState(null); // { numero, chiave }
  const [testoImpegno, setTestoImpegno] = useState("");

  // emoji
  const [mostraEmoji, setMostraEmoji] = useState(false);
  const textareaRef = useRef(null);

  const meseCorrente = format(meseVisualizzato, "MMMM yyyy", { locale: it });

  useEffect(() => {
    salvaImpegni(impegniPerGiorno);
  }, [impegniPerGiorno]);

  function vaiAlMesePrecedente() {
    setMeseVisualizzato((prev) => subMonths(prev, 1));
  }

  function vaiAlMeseSuccessivo() {
    setMeseVisualizzato((prev) => addMonths(prev, 1));
  }

  function apriFinestraPerGiorno(numero) {
    const chiave = creaChiaveData(meseVisualizzato, numero);
    const esistente = impegniPerGiorno[chiave] || "";
    setGiornoSelezionato({ numero, chiave });
    setTestoImpegno(esistente);
    setMostraEmoji(false);
    setModalAperta(true);
  }

  function chiudiFinestra() {
    setModalAperta(false);
    setGiornoSelezionato(null);
    setTestoImpegno("");
    setMostraEmoji(false);
  }

  function confermaImpegno() {
    if (!giornoSelezionato) return;

    const pulito = testoImpegno.trim();

    setImpegniPerGiorno((prev) => {
      const copia = { ...prev };

      if (!pulito) {
        delete copia[giornoSelezionato.chiave];
      } else {
        copia[giornoSelezionato.chiave] = pulito;
      }

      return copia;
    });

    chiudiFinestra();
  }

  function svuotaImpegno() {
    setTestoImpegno("");
    // rimetti il focus sul textarea
    setTimeout(() => textareaRef.current?.focus(), 0);
  }

  function inserisciEmojiNelTesto(emoji) {
    const ta = textareaRef.current;

    if (!ta) {
      setTestoImpegno((prev) => prev + emoji);
      return;
    }

    const start = ta.selectionStart ?? testoImpegno.length;
    const end = ta.selectionEnd ?? testoImpegno.length;

    const nuovo =
      testoImpegno.slice(0, start) + emoji + testoImpegno.slice(end);

    setTestoImpegno(nuovo);

    // riposiziona il cursore dopo l'emoji
    setTimeout(() => {
      ta.focus();
      const pos = start + emoji.length;
      ta.setSelectionRange(pos, pos);
    }, 0);
  }

  const celleCalendario = useMemo(() => {
    const numeroGiorni = getDaysInMonth(meseVisualizzato);

    const celle = [
      { tipo: "logo" },
      { tipo: "logo_spazio" },
      { tipo: "logo_spazio" },
    ];

    for (let giorno = 1; giorno <= numeroGiorni; giorno++) {
      const chiave = creaChiaveData(meseVisualizzato, giorno);
      const testo = impegniPerGiorno[chiave] || "";
      const occupato = Boolean(testo.trim());
      celle.push({ tipo: "giorno", numero: giorno, chiave, testo, occupato });
    }

    while (celle.length % 7 !== 0) {
      celle.push({ tipo: "vuoto" });
    }

    return celle;
  }, [meseVisualizzato, impegniPerGiorno]);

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
          <span aria-hidden="true">›</span>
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

          return (
            <button
              key={indice}
              className={`cella cella--giorno ${
                cella.occupato ? "cella--occupata" : ""
              }`}
              onClick={() => apriFinestraPerGiorno(cella.numero)}
              type="button"
              title="Clicca per aggiungere/modificare">
              {cella.occupato ? (
                <div className="giorno-impegno">{cella.testo}</div>
              ) : (
                <div className="giorno-numero">{cella.numero}</div>
              )}
            </button>
          );
        })}
      </div>

      {/* MODAL */}
      {modalAperta && (
        <div className="overlay" onClick={chiudiFinestra} role="presentation">
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true">
            <div className="modal-titolo">
              {giornoSelezionato
                ? `Cosa devi fare il ${giornoSelezionato.numero} ${format(
                    meseVisualizzato,
                    "MMMM",
                    { locale: it },
                  )}?`
                : "Aggiungi impegno"}
            </div>

            <textarea
              ref={textareaRef}
              className="modal-testo"
              value={testoImpegno}
              onChange={(e) => setTestoImpegno(e.target.value)}
              placeholder="Scrivi qui… ❤️"
              rows={4}
              autoFocus
            />

            {mostraEmoji && (
              <div className="emoji-pannello">
                <EmojiPicker
                  onEmojiClick={(e) => inserisciEmojiNelTesto(e.emoji)}
                  width="100%"
                  height={320}
                  previewConfig={{ showPreview: false }}
                />
              </div>
            )}

            <div className="modal-bottoni">
              {/* Pulsante emoji a sinistra di Annulla */}
              <button
                className="btn btn--ghost"
                type="button"
                onClick={() => setMostraEmoji((v) => !v)}>
                Emojii
              </button>

              <button
                className="btn btn--ghost"
                type="button"
                onClick={chiudiFinestra}>
                Annulla
              </button>

              <button
                className="btn btn--ghost"
                type="button"
                onClick={svuotaImpegno}>
                Clean
              </button>

              <button
                className="btn btn--ok"
                type="button"
                onClick={confermaImpegno}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
