<!-- title: Permessi | summary: Quali permessi di macOS servono per le funzioni che usi. | order: 3 -->

Puoi consultare l’elenco delle app e controllare la maggior parte delle versioni senza concedere altri permessi. Puoi verificare lo stato dei permessi in **Impostazioni → Diagnostica**.

## Accesso completo al disco

Se ti servono i controlli seguenti, concedi il permesso in **Impostazioni di Sistema → Privacy e Sicurezza → Accesso completo al disco**.

- **TestFlight.** In **Impostazioni → Generali** puoi scegliere quando controllare le versioni beta. Se disattivi il controllo, DuoUpdater lo salta. Se lo attivi senza concedere l’accesso, DuoUpdater non può leggere le build disponibili. Un avviso distinto segnala le build incompatibili. Per mantenere aggiornati i risultati, DuoUpdater può avviare TestFlight in background.
- **Clash Mi, CotEditor e Open Screen Sharing.** Con questo permesso DuoUpdater può leggere il canale di aggiornamento salvato. Senza accesso, di norma cerca le versioni stabili. Può comunque riconoscere una versione preliminare di CotEditor installata dal suo numero di versione.

## Installazione delle app

- **Gestione app** consente a DuoUpdater di sostituire le app installate al di fuori dell’App Store. Se macOS blocca la sostituzione, concedi il permesso in Privacy e Sicurezza e riprova.
- **Helper in background.** Per i download completi dall’App Store, autorizzalo in **Impostazioni di Sistema → Generali → Elementi login ed estensioni**. Può anche installare i file PKG supportati. In caso contrario, il pacchetto potrebbe aprirsi in Installer.
- **Accessibilità** consente a DuoUpdater di usare l’elenco Aggiornamenti dell’App Store per le app con restrizioni geografiche e di chiudere le finestre di Installer. I normali download completi non richiedono questo permesso. Lo usa anche il metodo incrementale sperimentale, nascosto di default.

DuoUpdater può chiudere e riaprire le app senza il permesso di Automazione. Se un cask richiede la chiusura di un’app, Homebrew può chiederti separatamente il permesso di controllarla.

## Notifiche

Le notifiche sono facoltative. Possono segnalare gli aggiornamenti disponibili, comunicarne l’esito e chiederti di chiudere o riaprire un’app. Per visualizzare il conteggio sull’icona nel Dock, attiva i badge nelle impostazioni delle notifiche di macOS.
