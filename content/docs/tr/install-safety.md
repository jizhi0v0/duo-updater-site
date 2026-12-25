<!-- title: Yükleme güvenliği | summary: Nelerin doğrulandığını, uygulamaların ne zaman kapanabileceğini ve önceki sürümü nasıl saklayacağınızı öğrenin. | order: 2 -->

## Güncellemeden önce bir kopya saklayın

**Yeni kullanıcılar için yedekleme saptanmış olarak kapalıdır.** Güncellemeden önce **Ayarlar → Yedekler** bölümünden yedeklemeyi açın. Bazı yükseltmelerde tek seferlik yedekleme seçeneği de sunulur. Yedek yalnızca uygulamanın kendisini kapsar. Belgelerinizi, ayarlarınızı ve veri tabanlarınızı ayrıca yedeklemeniz gerekir.

Kaydedilen kopyaları uygulamada veya `duo backups` komutuyla bulabilirsiniz.

Normal yedek alınmadığında App Store ve Homebrew güncellemelerinde kesinti durumunda kurtarma için geçici bir kopya oluşturulmaya çalışılır. Güncelleme başarılı olduğunda kopya silinir. Koruma varsayılan olarak açıktır. Kopya türünü görmek için imleci yedekleme ilerlemesinin üzerine getirin. Geçici kopyaları atlamak için **Ayarlar → Yedekler → Yükleme koruması** seçeneğini kapatın.

## DuoUpdater neleri denetler?

DuoUpdater, yüklemeden önce güncellemeyi yeniden denetler. Bir uygulamayı doğrudan değiştirirken kimliğini doğrular. Ana yürütülebilir dosyanın işlemci mimarisini belirleyebilirse bu Mac’in o mimariyi destekleyip desteklemediğini de denetler.

- **Geliştirici imzaları.** DuoUpdater normalde kod imzasını, imzalanmış uygulama tanıtıcısını ve geliştirici ekibini denetler. Geliştirici ekibi değiştiğinde devir işleminin ayrıca doğrulanması gerekir.
- **Güncelleme anahtarları ve özet değerleri.** Bazı uygulamalar Sparkle EdDSA anahtarı gibi güvenilir bir güncelleme anahtarı kullanır. Geliştirici imzası olmayan bazı uygulamalar için tek tıkla güncellemelere izin verebilirsiniz. Bu güncellemelerde dosyanın SHA-256 özetinin GitHub tarafından yayımlanan özetle eşleşmesi gerekir. Eşleşme, dosyanın bütünlüğünü doğrular ancak dosyayı kimin oluşturduğunu kanıtlamaz.
- **Yükleme paketleri.** DuoUpdater, PKG paketinin imzasını ve yükleme konumunu denetler. Paketteki yürütülebilir dosyaların işlemci mimarisini denetlemez.

Yeni bir lisans gerektirebilecek yükseltmelerde onayınız istenebilir. Onay istenip istenmeyeceği, sürüm akışına ve uygulamanın sürüm numaralandırma düzenine bağlıdır.

## Uygulamalar ne zaman kapanır?

Elle yapılan bir güncellemeden sonra DuoUpdater, varsayılan olarak çalışmakta olan uygulamadan kapanıp yeniden açılmasını ister. DuoUpdater uygulamayı hiçbir zaman kapanmaya zorlamaz. **Ayarlar → Genel** bölümünde otomatik yeniden açmayı kapatabilir ve uygulamayı daha sonra kendiniz yeniden başlatabilirsiniz.

**Otomatik Güncellemeler** saptanmış olarak kapalıdır. Bu özelliği açtığınızda güncellemeler normalde uygulama kapanana kadar bekler. Belirli bir uygulamanın çalışırken de güncellenmesine izin verirseniz DuoUpdater güncellemeyi indirip doğrulayabilir, uygulamayı yeni sürümle değiştirmeden **önce** kapanmasını isteyebilir ve ardından yeniden açabilir. Bu işlemler siz çalışırken gerçekleşebilir. Uygulama kapanmayı reddederse güncelleme bekler.
