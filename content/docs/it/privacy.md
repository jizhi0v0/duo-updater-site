<!-- title: Privacy | summary: Quali dati restano sul Mac e chi riceve le richieste di aggiornamento. | order: 4 -->

DuoUpdater non include SDK di analisi e non invia dati di telemetria. Cerca gli aggiornamenti rivolgendosi direttamente agli sviluppatori e a servizi come Apple, GitHub, Homebrew e xcodereleases.com. Una richiesta può rivelare quale app usi e la relativa versione.

## Aggiornamenti di DuoUpdater

`updates.duoupdater.app` distribuisce gli aggiornamenti e le note di rilascio. Solo i controlli degli aggiornamenti di DuoUpdater contribuiscono alla stima giornaliera delle installazioni attive. Le richieste includono la versione di DuoUpdater, senza dati dell’account, identificativi del dispositivo o elenchi delle app installate.

Il [servizio di aggiornamento open source](https://github.com/jizhi0v0/duo-updater/blob/main/workers/appcast/src/index.ts) usa il tuo indirizzo IP in memoria per selezionare uno dei 65.536 gruppi che cambiano ogni giorno. Conserva le stime giornaliere per versione ed elimina i gruppi. Non registra il tuo indirizzo IP. Cloudflare gestisce la connessione e conserva i propri registri delle richieste.

## Dati delle app e degli account

- **TestFlight.** Se i controlli sono attivi e hai concesso l’accesso completo al disco, DuoUpdater legge le build disponibili e consulta i dati locali dell’account per verificare se hai effettuato l’accesso all’App Store. Questa informazione resta sul Mac. Se è disponibile una beta più recente per iPhone o iPad, DuoUpdater può caricare in memoria i dati dell’account e della sessione presenti nella cache di TestFlight e le relative intestazioni delle richieste. Li invia solo a `testflight.apple.com` per verificare la compatibilità di quella build.
- **GitHub.** Il token che salvi ha la precedenza. Se non ne hai salvato uno e hai attivato la ricerca alternativa in Impostazioni, DuoUpdater prova a usare `GITHUB_TOKEN`, `GH_TOKEN` e `gh auth token`. Invia il token solo a `api.github.com`.
- **CleanShot X.** DuoUpdater invia la chiave di attivazione solo a `legit.maketheweb.io` per verificare il canale previsto dalla tua licenza. La esclude dai registri e dalla cache HTTP su disco.
- **TablePlus.** DuoUpdater legge la preferenza relativa alle versioni beta. Se è presente il file della licenza, cerca in una copia temporanea della cache locale dell’app la data che determina il diritto agli aggiornamenti. Queste informazioni restano sul Mac.
- **Xcode.** Se accedi per scaricare Xcode, la pagina di accesso di Apple si apre in DuoUpdater. Apple riceve direttamente la password e il codice di verifica. DuoUpdater conserva i cookie di sessione nel portachiavi e nel proprio archivio di dati web per le richieste ad Apple. Controlla la sessione ogni ora e può tentare di rinnovarla in background. In **Impostazioni → Xcode** puoi disattivare il rinnovo in background o scegliere **Esci e cancella**.

DuoUpdater conserva il token GitHub che hai salvato e la licenza di Alcove nel portachiavi locale, senza sincronizzarli con iCloud. Se hai configurato la licenza di Alcove, DuoUpdater la usa insieme ai dati di attivazione per comunicare con il servizio di aggiornamento di Alcove. Le pagine dei fornitori mostrate come note di rilascio usano un archivio temporaneo di dati web. Le icone di Homebrew possono provenire dai siti dei progetti o dagli avatar delle organizzazioni su GitHub. Il download di un’icona può rivelare quale strumento è installato.

Gli errori di installazione vengono registrati sul Mac. Il periodo di conservazione predefinito è di 30 giorni. In **Impostazioni → Diagnostica** puoi esaminare il resoconto e decidere se condividerlo.

## Host remoti

Se aggiungi un host Linux, DuoUpdater usa SSH per controllare i pacchetti APT o DNF5. Salva nelle preferenze locali l’host, la porta e l’eventuale percorso del file di identità. Il percorso indica a SSH dove trovare la chiave. Puoi disattivare i controlli in background per ciascun host. L’app chiede conferma prima di copiare la CLI per Linux. I controlli dei pacchetti non installano né aggiornano i pacchetti di sistema.

## Questo sito web

[Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) misura le visite usando dati come l’URL, la pagina di provenienza, la posizione approssimativa, il browser e il dispositivo. Elimina l’identificativo del visitatore dopo 24 ore.

[Vercel Speed Insights](https://vercel.com/docs/speed-insights/privacy-policy) misura le prestazioni delle pagine raccogliendo dati tra cui l’URL, l’elemento della pagina interessato, il dispositivo, il tipo di connessione e il Paese. Nessuno dei due script richiede cookie di terze parti. Il sito funziona anche se li blocchi entrambi.
