<!-- title: Sicurezza dell’installazione | summary: Quali controlli vengono eseguiti, quando un’app può chiudersi e come conservare una copia da ripristinare. | order: 2 -->

## Conservare una copia prima dell’aggiornamento

**Per i nuovi utenti, i backup sono disattivati di default.** Attivali in **Impostazioni → Backup** prima di aggiornare. Per alcuni aggiornamenti puoi anche eseguire un backup una tantum. Il backup include solo l’app. Documenti, impostazioni e database richiedono backup separati.

Trovi le copie salvate nell’app o con `duo backups`.

Senza un backup normale, gli aggiornamenti da App Store e Homebrew tentano di creare una copia temporanea per il ripristino in caso di interruzione. La copia viene eliminata se l’aggiornamento riesce. La protezione è attiva per impostazione predefinita. Passa il puntatore sull’avanzamento del backup per vedere il tipo di copia. Per evitare copie temporanee, disattiva **Impostazioni → Backup → Protezione installazione**.

## Cosa verifica DuoUpdater

DuoUpdater ricontrolla l’aggiornamento prima di installarlo. Quando sostituisce direttamente un’app, ne verifica l’identità. Se riesce a determinare l’architettura dell’eseguibile principale, verifica che il Mac la supporti.

- **Firme degli sviluppatori.** Di norma DuoUpdater verifica la firma del codice, l’identificativo dell’app incluso nella firma e il team di sviluppo. Se il team cambia, il passaggio al nuovo team deve essere verificato espressamente.
- **Chiavi di aggiornamento e hash.** Alcune app usano una chiave di aggiornamento attendibile, ad esempio una chiave EdDSA di Sparkle. Per alcune app prive di firma dello sviluppatore, puoi consentire gli aggiornamenti con un clic. In questo caso, l’hash SHA-256 del file deve corrispondere a quello pubblicato da GitHub. La corrispondenza conferma l’integrità del file, ma non dimostra chi lo ha creato.
- **Pacchetti di installazione.** DuoUpdater verifica la firma del pacchetto PKG e la destinazione di installazione. Non verifica l’architettura del processore richiesta dagli eseguibili contenuti nel pacchetto.

DuoUpdater può chiederti conferma per gli aggiornamenti che potrebbero richiedere una nuova licenza. La richiesta dipende dal feed degli aggiornamenti e dal sistema di numerazione delle versioni dell’app.

## Quando si chiudono le app

Dopo un aggiornamento manuale, per impostazione predefinita DuoUpdater chiede all’app in esecuzione di chiudersi e riaprirsi. Non forza mai la chiusura dell’app. Puoi disattivare la riapertura automatica in **Impostazioni → Generali** e riavviare l’app manualmente in seguito.

Gli **aggiornamenti automatici** sono disattivati di default. Quando li attivi, di norma DuoUpdater attende che l’app sia chiusa. Se consenti anche a una determinata app di aggiornarsi mentre è in esecuzione, DuoUpdater può scaricare e verificare l’aggiornamento, chiedere all’app di chiudersi **prima** di sostituirla, quindi riaprirla. Può succedere mentre lavori. Se l’app rifiuta di chiudersi, l’aggiornamento viene rimandato.
