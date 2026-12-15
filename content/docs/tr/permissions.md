<!-- title: İzinler | summary: Kullandığınız özellikler için hangi macOS izinlerinin gerektiğini öğrenin. | order: 3 -->

Ek izin vermeden uygulamalarınıza göz atabilir ve çoğunun sürümünü denetleyebilirsiniz. İzinlerin durumunu **Ayarlar → Tanılama** bölümünde görebilirsiniz.

## Tam Disk Erişimi

Aşağıdaki denetimlere ihtiyacınız varsa **Sistem Ayarları → Gizlilik ve Güvenlik → Tam Disk Erişimi** bölümünden izin verin.

- **TestFlight.** Beta sürümlerinin ne zaman denetleneceğini **Ayarlar → Genel** bölümünden seçin. Denetim kapalıysa DuoUpdater bu adımı atlar. Denetim açık olduğu hâlde erişim izni yoksa kullanılabilir derlemeleri okuyamaz. Uyumsuz derlemeler için ayrı bir uyarı gösterilir. Sonuçları güncel tutmak için TestFlight arka planda açılabilir.
- **Clash Mi, CotEditor ve Open Screen Sharing.** Bu izin, DuoUpdater’ın kayıtlı güncelleme kanalını okumasını sağlar. İzin verilmezse denetimlerde genellikle kararlı sürümler izlenir. Yüklü bir CotEditor ön sürümü, sürüm numarasından yine de tanınabilir.

## Uygulamaları yükleme

- **Uygulama Yönetimi**, DuoUpdater’ın App Store dışından yüklenen uygulamaları yeni sürümleriyle değiştirmesine izin verir. macOS bu işlemi engellerse Gizlilik ve Güvenlik bölümünden izin verip yeniden deneyin.
- **Arka plan yardımcısı.** App Store’dan bir uygulamanın tam paketini indirmek için **Sistem Ayarları → Genel → Giriş Öğeleri ve Genişletmeler** bölümünden yardımcıya onay verin. Yardımcı, desteklenen PKG dosyalarını da yükleyebilir. Onay verilmezse paket Yükleyici’de açılabilir.
- **Erişilebilirlik**, DuoUpdater’ın bölge kısıtlaması olan uygulamalar için App Store’daki Güncellemeler listesini kullanmasına ve Yükleyici pencerelerini kapatmasına izin verir. Standart tam indirmeler için bu izin gerekmez. Saptanmış olarak gizli olan deneysel artımlı güncelleme yöntemi de bu izni kullanır.

DuoUpdater, Otomasyon izni olmadan uygulamaları kapatıp yeniden açabilir. Bir cask paketi uygulamanın kapanmasını gerektiriyorsa Homebrew, uygulamayı denetlemek için ayrıca izin isteyebilir.

## Bildirimler

Bildirimler isteğe bağlıdır. Yeni güncellemeleri ve işlem sonuçlarını bildirebilir, bir uygulamayı kapatmanızı veya yeniden açmanızı isteyebilir. Dock’taki simgede güncelleme sayısını görmek için macOS bildirim ayarlarında işaretleri açın.
