<!-- title: Il comando duo | summary: Elenca le app, cerca gli aggiornamenti e installali da Terminale. | order: 5 -->

Il comando `duo` usa lo stesso motore di aggiornamento dell’app per Mac e ne condivide gli elenchi delle app ignorate e delle versioni saltate. Per compilarlo dal repository del codice sorgente con `make cli` servono Xcode e la firma con Developer ID.

## Controllare questo Mac

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list` elenca le app e gli strumenti installati senza collegarsi a internet. Per i controlli locali, solo `duo check` accetta `--source`. Se indichi più fonti, separale con una virgola, come in `sparkle,github`. Entrambi i comandi accettano `--include-hidden`.

L’output di `duo check --json` inizia con la versione dello schema e il comando. Ogni riga successiva descrive un’app o uno strumento. Alcune righe segnalano un controllo incompleto.

## Installare e risolvere i problemi

```sh
duo install Cursor
duo doctor
duo backups
```

Sostituisci `Cursor` con il nome di un’app o di uno strumento. Per gli aggiornamenti dell’App Store usa l’app per Mac. Se un’altra installazione blocca l’operazione, attendi che termini. `duo doctor` verifica i requisiti di installazione e `duo backups` elenca le copie salvate.

## Controllare un host Linux

`duo remote check` consulta tramite SSH gli aggiornamenti disponibili per i pacchetti. Specifica `--host` e aggiungi `--existing` con il percorso assoluto della CLI sull’host remoto oppure `--manifest` con il file manifest locale. Per selezionare il gestore di pacchetti, scegli `--source apt` o `--source dnf5`.

Per copiare e verificare la CLI con un’operazione separata, `duo remote sync` richiede `--host` e `--manifest`. Nessuno dei due comandi aggiorna i pacchetti di sistema. Esegui `duo help` per consultare la sintassi completa.
