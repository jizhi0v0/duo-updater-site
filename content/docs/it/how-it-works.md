<!-- title: Come funziona | summary: Da dove provengono le versioni e cosa succede quando scegli Aggiorna. | order: 1 -->

DuoUpdater esamina le cartelle Applicazioni di sistema e dell’utente, la cartella Utility ed entrambe le cartelle dei metodi di input. Puoi aggiungere altre posizioni in **Impostazioni → Cartelle**.

## Ricerca degli aggiornamenti

DuoUpdater controlla la copia installata e il relativo canale di distribuzione. Per due copie della stessa app possono essere disponibili aggiornamenti diversi.

- **App Store.** Se hai installato un’app per iPhone o iPad, DuoUpdater controlla la versione dell’app per iOS e la compatibilità con il Mac. Se hai installato un’edizione per Mac con aggiornamenti indipendenti, ne cerca la versione sulla pagina del prodotto per Mac.
- **Homebrew.** DuoUpdater usa Homebrew per controllare i cask ufficiali e di terze parti, compresi quelli contrassegnati con `auto_updates`. Se Homebrew non offre una versione più recente, DuoUpdater può consultare anche altre fonti. Puoi scegliere se farlo per ogni app.
- **App gestite.** In genere Setapp, TestFlight e JetBrains Toolbox gestiscono autonomamente gli aggiornamenti. Per le versioni beta e release candidate di Xcode, DuoUpdater segue il canale della versione installata.
- **Download diretti.** DuoUpdater consulta fonti come Sparkle, MyGo, GitHub Releases, i siti degli sviluppatori e i manifest di aggiornamento di Electron. Alcune fonti indicano la versione disponibile senza offrire l’installazione diretta.

## Installazione degli aggiornamenti

Per i download diretti supportati, l’opzione predefinita è **Sostituisci sempre**, anche se l’app dispone di un proprio sistema di aggiornamento. Per lasciare che un’app in esecuzione si aggiorni da sola, scegli **Impostazioni → Generali → App che si aggiornano da sole → Rimanda se in esecuzione**. Alcuni aggiornamenti richiedono il sistema di aggiornamento dell’app stessa.

Per i download completi dall’App Store serve l’helper in background. Se non l’hai ancora autorizzato, abilitalo e riprova. Per alcune app si apre la relativa pagina nell’App Store. Se l’app proviene da una regione dello store diversa da quella del tuo account, DuoUpdater richiede il permesso di Accessibilità per usare l’elenco degli aggiornamenti dell’App Store.

Di solito Homebrew aggiorna le app installate tramite cask. Per i pacchetti supportati, l’installazione può avvenire tramite l’helper o aprirsi in Installer di macOS.

## Strumenti e host remoti

L’area di lavoro raggruppa i pacchetti Homebrew e gli altri strumenti da riga di comando in base al metodo di installazione. In **Impostazioni → Host remoti**, aggiungi un host Linux per verificare tramite SSH se sono disponibili aggiornamenti APT o DNF5. Questi controlli lasciano invariati i pacchetti di sistema.
