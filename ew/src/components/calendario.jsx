import "./calendario.css";
import { useMemo, useRef, useState } from "react";
import { addMonths, subMonths, format, getDaysInMonth } from "date-fns";
import { it } from "date-fns/locale";
import EmojiPicker from "emoji-picker-react";
import useCalendarioCondiviso from "./useCalendarioCondiviso";

const GIORNI_SETTIMANA = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function Calendario() {
  const {
    codice,
    pronto,
    errore,
    impegniPerGiorno,
    collegaInvito,
    salvaGiorno,
  } = useCalendarioCondiviso();

  const [invito, setInvito] = useState("");
  const [meseVisualizzato, setMeseVisualizzato] = useState(() => new Date());

  const [giornoSelezionato, setGiornoSelezionato] = useState(null);
  const [testoImpegno, setTestoImpegno] = useState("");
  const [mostraEmoji, setMostraEmoji] = useState(false);
  const [salvataggio, setSalvataggio] = useState(false);
  const [erroreSalvataggio, setErroreSalvataggio] = useState("");

  const textareaRef = useRef(null);

  const meseCorrente = format(meseVisualizzato, "MMMM yyyy", { locale: it });

  const celleCalendario = useMemo(() => {
    const anno = meseVisualizzato.getFullYear();
    const mese = meseVisualizzato.getMonth();
    const numeroGiorni = getDaysInMonth(meseVisualizzato);

    const celle = [
      { tipo: "logo" },
      { tipo: "logo_spazio" },
      { tipo: "logo_spazio" },
    ];

    for (let giorno = 1; giorno <= numeroGiorni; giorno++) {
      const data = new Date(anno, mese, giorno);
      const chiave = format(data, "yyyy-MM-dd");
      const testo = impegniPerGiorno[chiave] || "";

      celle.push({
        tipo: "giorno",
        numero: giorno,
        giornoSettimana: GIORNI_SETTIMANA[data.getDay()],
        chiave,
        testo,
        occupato: Boolean(testo.trim()),
      });
    }

    while (celle.length % 7 !== 0) {
      celle.push({ tipo: "vuoto" });
    }

    return celle;
  }, [meseVisualizzato, impegniPerGiorno]);

  function vaiAlMesePrecedente() {
    setMeseVisualizzato((prev) => subMonths(prev, 1));
  }

  function vaiAlMeseSuccessivo() {
    setMeseVisualizzato((prev) => addMonths(prev, 1));
  }

  function apriFinestraPerGiorno(cella) {
    setGiornoSelezionato({ numero: cella.numero, chiave: cella.chiave });
    setTestoImpegno(cella.testo);
    setMostraEmoji(false);
    setErroreSalvataggio("");
  }

  function chiudiFinestra() {
    setGiornoSelezionato(null);
    setTestoImpegno("");
    setMostraEmoji(false);
    setErroreSalvataggio("");
  }

  async function confermaImpegno() {
    if (!giornoSelezionato || salvataggio) return;

    setSalvataggio(true);
    setErroreSalvataggio("");
    setMostraEmoji(false);

    try {
      await salvaGiorno(giornoSelezionato.chiave, testoImpegno.trim());
      chiudiFinestra();
    } catch {
      setErroreSalvataggio(
        "Salvataggio non riuscito. Il testo è ancora qui. Riprova.",
      );
    } finally {
      setSalvataggio(false);
    }
  }

  function svuotaImpegno() {
    setTestoImpegno("");
    textareaRef.current?.focus();
  }

  function inserisciEmojiNelTesto(emoji) {
    const textarea = textareaRef.current;

    if (!textarea) {
      setTestoImpegno((prev) => prev + emoji);
      return;
    }

    const inizio = textarea.selectionStart ?? testoImpegno.length;
    const fine = textarea.selectionEnd ?? testoImpegno.length;

    setTestoImpegno(
      testoImpegno.slice(0, inizio) + emoji + testoImpegno.slice(fine),
    );

    requestAnimationFrame(() => {
      if (textareaRef.current !== textarea) return;
      textarea.focus();
      const posizione = inizio + emoji.length;
      textarea.setSelectionRange(posizione, posizione);
    });
  }

  if (!codice || errore) {
    return (
      <main
        className="pagina"
        style={{
          display: "grid",
          placeItems: "center",
          gridTemplateRows: "1fr",
        }}>
        <form
          className="modal"
          style={{ display: "grid", gap: "12px", color: "#333333" }}
          onSubmit={(evento) => {
            evento.preventDefault();
            collegaInvito(invito);
          }}>
          <label className="modal-titolo" htmlFor="invito-sf">
            Apri il vostro calendario SF ❤️
          </label>

          <input
            id="invito-sf"
            className="modal-testo"
            type="text"
            value={invito}
            onChange={(evento) => setInvito(evento.target.value)}
            placeholder="Incolla il link o il codice di invito"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            required
          />

          {errore && <p role="alert">{errore}</p>}

          <button type="submit" className="btn btn--ok">
            Apri calendario
          </button>

          {codice && errore && (
            <button
              type="button"
              className="btn btn--ok"
              onClick={() => collegaInvito(codice)}>
              Riprova con il calendario salvato
            </button>
          )}
        </form>
      </main>
    );
  }

  if (!pronto) {
    return (
      <main className="pagina">
        <p role="status">Collegamento al calendario SF…</p>
      </main>
    );
  }

  return (
    <div className="pagina">
      <div className="barra-navigazione">
        <button
          className="freccia"
          onClick={vaiAlMesePrecedente}
          type="button"
          aria-label="Mese precedente">
          <span aria-hidden="true">‹</span>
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
              key={cella.chiave}
              className={`cella cella--giorno ${
                cella.occupato ? "cella--occupata" : ""
              }`}
              onClick={() => apriFinestraPerGiorno(cella)}
              type="button"
              title="Clicca per aggiungere/modificare">
              <span className="giorno-settimana" lang="en">
                {cella.giornoSettimana}
              </span>

              {cella.occupato ? (
                <span className="giorno-impegno">{cella.testo}</span>
              ) : (
                <span className="giorno-numero">{cella.numero}</span>
              )}
            </button>
          );
        })}
      </div>

      {giornoSelezionato && (
        <div
          className="overlay"
          onClick={salvataggio ? undefined : chiudiFinestra}
          role="presentation">
          <div
            className="modal"
            onClick={(evento) => evento.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titolo-impegno"
            aria-busy={salvataggio}>
            <div className="modal-titolo" id="titolo-impegno">
              Cosa devi fare il {giornoSelezionato.numero}{" "}
              {format(meseVisualizzato, "MMMM", { locale: it })}?
            </div>

            <textarea
              ref={textareaRef}
              className="modal-testo"
              value={testoImpegno}
              onChange={(evento) => setTestoImpegno(evento.target.value)}
              placeholder="Scrivi qui… ❤️"
              aria-labelledby="titolo-impegno"
              rows={4}
              autoFocus
              disabled={salvataggio}
            />

            {mostraEmoji && (
              <div className="emoji-pannello">
                <EmojiPicker
                  onEmojiClick={(evento) =>
                    inserisciEmojiNelTesto(evento.emoji)
                  }
                  width="100%"
                  height={320}
                  previewConfig={{ showPreview: false }}
                />
              </div>
            )}

            {erroreSalvataggio && (
              <p role="alert" style={{ color: "#a11717" }}>
                {erroreSalvataggio}
              </p>
            )}

            <div className="modal-bottoni">
              <button
                className="btn btn--ghost"
                type="button"
                onClick={() => setMostraEmoji((prev) => !prev)}
                disabled={salvataggio}>
                Emojii
              </button>

              <button
                className="btn btn--ghost"
                type="button"
                onClick={chiudiFinestra}
                disabled={salvataggio}>
                Annulla
              </button>

              <button
                className="btn btn--ghost"
                type="button"
                onClick={svuotaImpegno}
                disabled={salvataggio}>
                Clean
              </button>

              <button
                className="btn btn--ok"
                type="button"
                onClick={confermaImpegno}
                disabled={salvataggio}>
                {salvataggio ? "Salvo…" : "OK"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
