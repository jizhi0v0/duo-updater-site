<!-- title: Nasıl çalışır | summary: Sürüm bilgilerinin nereden alındığını ve Güncelle’yi seçtiğinizde neler olduğunu öğrenin. | order: 1 -->

DuoUpdater, sistemin ve kullanıcının Uygulamalar klasörlerini, İzlenceler klasörünü ve her iki giriş yöntemi klasörünü tarar. **Ayarlar → Klasörler** bölümünden başka konumlar ekleyebilirsiniz.

## Güncellemeleri bulma

DuoUpdater, yüklediğiniz kopyayı ve bu kopyanın yayın kanalını denetler. Aynı uygulamanın iki kopyası için farklı güncellemeler bulunabilir.

- **App Store.** Mac’inizde bir iPhone veya iPad uygulaması yüklüyse DuoUpdater, uygulamanın iOS sürümünü ve Mac ile uyumluluğunu denetler. Bağımsız olarak güncellenen bir Mac sürümü yüklüyse sürüm bilgisini Mac ürün sayfasından alır.
- **Homebrew.** DuoUpdater, `auto_updates` olarak işaretlenenler de dahil olmak üzere resmî ve üçüncü taraf cask paketlerini Homebrew aracılığıyla denetler. Homebrew’da daha yeni bir sürüm bulunmazsa diğer kaynaklar da denetlenebilir. Bu seçimi her uygulama için ayrı ayrı yapabilirsiniz.
- **Yönetilen uygulamalar.** Setapp, TestFlight ve JetBrains Toolbox genellikle güncellemeleri kendileri yönetir. Xcode’un beta ve sürüm adayı (RC) güncellemeleri için DuoUpdater, yüklü Xcode sürümünün yayın kanalını izler.
- **Doğrudan indirmeler.** DuoUpdater, Sparkle, MyGo, GitHub Releases, geliştirici web siteleri ve Electron güncelleme bildirim dosyaları gibi kaynakları denetler. Bazı kaynaklar sürüm bilgisi sunsa da doğrudan yüklemeye olanak tanımaz.

## Güncellemeleri yükleme

Desteklenen doğrudan indirmelerde, uygulamanın kendi güncelleyicisi olsa bile **Her zaman değiştir** seçeneği saptanmış olarak gelir. Çalışan bir uygulamanın güncellemeyi kendisinin yönetmesi için **Ayarlar → Genel → Kendini güncelleyen uygulamalar → Çalışırken ertele** seçeneğini belirleyin. Bazı yükseltmeler için uygulamanın kendi güncelleyicisi gerekir.

App Store’dan bir uygulamanın tam paketini indirmek için arka plan yardımcısı gerekir. Henüz onay vermediyseniz yardımcıyı etkinleştirip yeniden deneyin. Bazı uygulamalar App Store’da açılır. Uygulamanın alındığı mağazanın bölgesi hesabınızın bölgesinden farklıysa DuoUpdater’ın App Store’daki güncelleme listesini kullanabilmesi için Erişilebilirlik izni gerekir.

Cask ile yüklenen uygulamaları genellikle Homebrew günceller. Desteklenen paketler yardımcı aracılığıyla yüklenebilir veya macOS’in Yükleyici uygulamasında açılabilir.

## Araçlar ve uzak makineler

Çalışma alanında Homebrew paketleri ve diğer komut satırı araçları yükleme yöntemine göre gruplandırılır. APT veya DNF5 güncellemelerini SSH üzerinden denetlemek için **Ayarlar → Uzak Makineler** bölümünden bir Linux makinesi ekleyin. Bu denetimler sistem paketlerinde değişiklik yapmaz.
