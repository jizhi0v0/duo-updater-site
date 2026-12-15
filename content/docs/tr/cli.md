<!-- title: duo komutu | summary: Terminal’de uygulamaları listeleyin, güncellemeleri denetleyin ve yükleyin. | order: 5 -->

`duo` komutu, Mac uygulamasıyla aynı güncelleme altyapısını ve aynı yok sayma ve atlama listelerini kullanır. Kaynak kod deposunda `make cli` komutuyla derleme yapmak için Xcode ve Developer ID ile imzalama gerekir.

## Bu Mac’i denetleme

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list`, yüklü uygulamaları ve araçları çevrimdışı olarak listeler. Yerel denetimlerde `--source` seçeneğini yalnızca `duo check` kabul eder. Birden fazla kaynağı `sparkle,github` örneğindeki gibi virgülle ayırın. Her iki komut da `--include-hidden` seçeneğini kabul eder.

`duo check --json` çıktısı şema sürümü ve komutla başlar. Sonraki her satır bir uygulama veya araç hakkında bilgi verir. Bazı satırlar denetimin tamamlanamadığını bildirir.

## Yükleme ve sorun giderme

```sh
duo install Cursor
duo doctor
duo backups
```

`Cursor` yerine bir uygulama veya araç adı yazın. App Store güncellemeleri için Mac uygulamasını kullanın. Başka bir yükleme işlemi kilidi tutuyorsa işlemin bitmesini bekleyin. `duo doctor` yükleme gereksinimlerini denetler, `duo backups` ise kaydedilen kopyaları listeler.

## Linux makinesini denetleme

`duo remote check`, paket güncellemelerini SSH üzerinden okur. `--host` seçeneğini belirtin. Ardından `--existing` ile uzak makinedeki CLI’ın mutlak yolunu veya `--manifest` ile yerel bildirim dosyasını belirtin. Paket yöneticisini seçmek için `--source apt` ya da `--source dnf5` kullanın.

CLI’ı ayrı bir işlemle kopyalayıp doğrulayan `duo remote sync` komutu için `--host` ve `--manifest` seçenekleri gerekir. İki komut da sistem paketlerini yükseltmez. Komut söz diziminin tamamını görmek için `duo help` komutunu çalıştırın.
