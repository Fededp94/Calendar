import { useMemo, useRef, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  runTransaction,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase";

const CHIAVE_INVITO = "sf_calendario_attivo";
const CHIAVE_VECCHI_IMPEGNI = "ew_impegni_v1";
const FORMATO_CODICE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function estraiCodice(valore) {
  const testo = valore.trim();
  const codice = testo.includes("#") ? testo.split("#").pop() : testo;
  return FORMATO_CODICE.test(codice) ? codice : "";
}

function leggiCodice() {
  const invito = estraiCodice(window.location.hash);
  return invito || estraiCodice(localStorage.getItem(CHIAVE_INVITO) || "");
}

async function importaVecchiImpegni(codice) {
  const raw = localStorage.getItem(CHIAVE_VECCHI_IMPEGNI);
  if (!raw) return;

  const vecchi = JSON.parse(raw);
  if (!vecchi || typeof vecchi !== "object" || Array.isArray(vecchi)) {
    throw new Error("Archivio locale non valido");
  }

  for (const [data, testo] of Object.entries(vecchi)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) continue;
    if (typeof testo !== "string" || !testo.trim()) continue;

    const marcatore = `sf_importato_${codice}_${data}`;
    if (localStorage.getItem(marcatore)) continue;

    const riferimento = doc(db, "calendari", codice, "impegni", data);

    await runTransaction(db, async (transazione) => {
      const esistente = await transazione.get(riferimento);
      if (!esistente.exists()) {
        transazione.set(riferimento, { testo: testo.trim() });
      }
    });

    localStorage.setItem(marcatore, "1");
  }
}

export default function useCalendarioCondiviso() {
  const [codice, setCodice] = useState(leggiCodice);
  const [impegniPerGiorno, setImpegniPerGiorno] = useState({});
  const [pronto, setPronto] = useState(false);
  const [errore, setErrore] = useState("");

  useEffect(() => {
    if (!codice) return;

    let attivo = true;
    let disiscrivi;
    setPronto(false);
    setErrore("");

    async function collega() {
      try {
        await importaVecchiImpegni(codice);
        if (!attivo) return;

        const impegni = collection(db, "calendari", codice, "impegni");

        disiscrivi = onSnapshot(
          impegni,
          { includeMetadataChanges: true },
          (snapshot) => {
            if (!attivo) return;

            const giorni = {};
            snapshot.forEach((elemento) => {
              giorni[elemento.id] = elemento.data().testo;
            });
            setImpegniPerGiorno(giorni);

            if (!snapshot.metadata.fromCache) {
              localStorage.setItem(CHIAVE_INVITO, codice);
              setPronto(true);
            }
          },
          () => {
            if (!attivo) return;
            setPronto(false);
            setErrore(
              "Accesso al calendario non riuscito. Controlla il link di invito.",
            );
          },
        );
      } catch {
        if (attivo) {
          setErrore(
            "Collegamento non riuscito. Controlla il link e la connessione, poi riprova.",
          );
        }
      }
    }

    collega();

    return () => {
      attivo = false;
      disiscrivi?.();
    };
  }, [codice]);

  function collegaInvito(valore) {
    const nuovoCodice = estraiCodice(valore);
    if (!nuovoCodice) {
      setErrore("Incolla il link completo oppure il codice del calendario.");
      return;
    }

    // Il ricaricamento permette anche di riprovare con lo stesso invito.
    window.history.replaceState(null, "", `#${nuovoCodice}`);
    window.location.reload();
  }

  async function salvaGiorno(data, testo) {
    if (!codice || !pronto) throw new Error("Calendario non collegato");

    const riferimento = doc(db, "calendari", codice, "impegni", data);
    if (testo) {
      await setDoc(riferimento, { testo });
    } else {
      await deleteDoc(riferimento);
    }
  }

  return {
    codice,
    pronto,
    errore,
    impegniPerGiorno,
    collegaInvito,
    salvaGiorno,
  };
}
