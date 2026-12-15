<!-- title: Gizlilik | summary: Hangi verilerin Mac’inizde kaldığını ve güncelleme isteklerinin kimlere gönderildiğini öğrenin. | order: 4 -->

DuoUpdater analiz SDK’sı içermez ve telemetri verisi göndermez. Güncellemeleri denetlemek için doğrudan geliştiricilere ve Apple, GitHub, Homebrew ve xcodereleases.com gibi servislere bağlanır. Bir istek, hangi uygulamayı ve sürümü kullandığınızı açığa çıkarabilir.

## DuoUpdater’ın kendi güncellemeleri

`updates.duoupdater.app` güncellemeleri ve sürüm notlarını sunar. Günlük etkin kurulum sayısı tahmininde yalnızca DuoUpdater’ın kendi güncelleme denetimleri kullanılır. Bu istekler uygulama sürümünü içerir. Hesap bilgileri, aygıt tanıtıcısı veya yüklü uygulamaların listesi gönderilmez.

[Açık kaynaklı güncelleme servisi](https://github.com/jizhi0v0/duo-updater/blob/main/workers/appcast/src/index.ts), her gün değişen 65.536 gruptan birini seçmek için IP adresinizi bellekte işler. Sürüme göre günlük tahminleri saklar ve grupları siler. IP adresinizi günlüklere kaydetmez. Bağlantıyı Cloudflare yönetir ve kendi istek günlüklerini tutar.

## Uygulama ve hesap verileri

- **TestFlight.** Denetimler açıksa ve Tam Disk Erişimi verilmişse DuoUpdater kullanılabilir derlemeleri okur ve App Store’da oturum açıp açmadığınızı belirlemek için yerel hesap kayıtlarını denetler. Oturum durumu Mac’inizde kalır. Daha yeni bir iPhone veya iPad beta sürümü bulunduğunda DuoUpdater, TestFlight’ın önbelleğindeki hesap ve oturum bilgilerini ve bunlarla eşleşen istek başlıklarını belleğe okuyabilir. Bu bilgileri yalnızca ilgili derlemenin uyumluluğunu denetlemek üzere `testflight.apple.com` adresine gönderir.
- **GitHub.** Kaydettiğiniz erişim belirteci önceliklidir. Bir belirteç kaydetmediyseniz ve Ayarlar’da alternatif kaynakları kullanma seçeneği açıksa DuoUpdater sırasıyla `GITHUB_TOKEN`, `GH_TOKEN` ve `gh auth token` kaynaklarını dener. Belirteci yalnızca `api.github.com` adresine gönderir.
- **CleanShot X.** Lisansınızın geçerli olduğu kanalı denetlemek için etkinleştirme anahtarınız yalnızca `legit.maketheweb.io` adresine gönderilir. DuoUpdater bu anahtarı günlüklere veya HTTP disk önbelleğine kaydetmez.
- **TablePlus.** DuoUpdater beta sürümü tercihinizi okur. Lisans dosyası varsa uygulamanın yerel önbelleğinin geçici bir kopyasında güncelleme hakkınızın hangi tarihe kadar geçerli olduğuna bakar. Bu bilgiler Mac’inizde kalır.
- **Xcode.** Xcode’u indirmek için giriş yaptığınızda Apple’ın giriş sayfası DuoUpdater içinde açılır. Parolanız ve doğrulama kodunuz doğrudan Apple’a iletilir. DuoUpdater, Apple’a göndereceği isteklerde kullanmak üzere oturum çerezlerini Anahtar Zinciri’nde ve kendi web verileri deposunda saklar. Oturumu saatte bir denetler ve arka planda yenilemeyi deneyebilir. **Ayarlar → Xcode** bölümünde arka planda yenilemeyi kapatabilir veya **Oturumu Kapat ve Temizle** seçeneğini belirleyebilirsiniz.

DuoUpdater, kaydettiğiniz GitHub erişim belirtecini ve Alcove lisansını iCloud ile eşzamanlamadan yerel Anahtar Zinciri’nde saklar. Yapılandırdıysanız Alcove lisansınızı ve etkinleştirme bilgilerinizi Alcove’un güncelleme servisine gönderir. Sürüm notları olarak gösterilen geliştirici sayfaları geçici bir web verileri deposu kullanır. Homebrew simgeleri proje web sitelerinden veya GitHub’daki kuruluşların profil resimlerinden alınabilir. Bir simgenin alınması, hangi aracın yüklü olduğunu açığa çıkarabilir.

Yükleme hataları Mac’inizde günlüğe kaydedilir. Saptanmış saklama süresi 30 gündür. **Ayarlar → Tanılama** bölümünde raporu inceleyebilir ve paylaşıp paylaşmayacağınıza karar verebilirsiniz.

## Uzak makineler

Bir Linux makinesi eklerseniz DuoUpdater, APT veya DNF5 paketlerini SSH üzerinden denetler. Makine adresini, kapı numarasını ve isteğe bağlı olarak kimlik dosyasının yolunu yerel tercihlere kaydeder. Dosya yolu, SSH’ye anahtarı nerede bulacağını gösterir. Arka plan denetimlerini her makine için ayrı ayrı kapatabilirsiniz. Uygulama, Linux CLI’ını kopyalamadan önce onayınızı ister. Paket denetimleri sistem paketlerini yüklemez veya yükseltmez.

## Bu web sitesi

[Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy), URL, yönlendiren sayfa, yaklaşık konum, tarayıcı ve aygıt gibi verileri kullanarak ziyaretleri ölçer. Ziyaretçi tanıtıcısını 24 saat sonra siler.

[Vercel Speed Insights](https://vercel.com/docs/speed-insights/privacy-policy), URL, etkilenen sayfa öğesi, aygıt, bağlantı türü ve ülke gibi verileri kullanarak sayfa performansını ölçer. İki betik de üçüncü taraf çerezlerine ihtiyaç duymaz. Her ikisi de engellendiğinde site çalışmaya devam eder.
