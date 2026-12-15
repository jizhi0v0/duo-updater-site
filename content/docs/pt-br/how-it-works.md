<!-- title: Como funciona | summary: Saiba como o DuoUpdater encontra e instala atualizações. | order: 1 -->

O DuoUpdater examina as pastas Aplicativos do sistema e do usuário, a pasta Utilitários e as duas pastas de métodos de entrada. Adicione outros locais em **Ajustes → Pastas**.

## Como o DuoUpdater encontra atualizações

O DuoUpdater verifica a cópia instalada e o canal de distribuição dela. Duas cópias do mesmo app podem ter atualizações diferentes.

- **App Store.** Se você instalou um app de iPhone ou iPad, o DuoUpdater verifica a versão do app para iOS e a compatibilidade com o Mac. Se instalou uma edição para Mac com atualizações próprias, ele consulta a versão na página do produto para Mac.
- **Homebrew.** O DuoUpdater usa o Homebrew para verificar casks oficiais e de terceiros, inclusive os marcados com `auto_updates`. Quando o Homebrew não tem uma versão mais recente, o DuoUpdater também pode consultar outras fontes. Você pode configurar essa opção para cada app.
- **Apps gerenciados.** Setapp, TestFlight e JetBrains Toolbox geralmente cuidam das próprias atualizações. Para versões beta e candidatas a lançamento do Xcode, o DuoUpdater segue o canal da versão instalada.
- **Downloads diretos.** O DuoUpdater consulta fontes como Sparkle, MyGo, GitHub Releases, sites de desenvolvedores e manifestos de atualização do Electron. Algumas fontes informam a versão disponível sem oferecer instalação direta.

## Como instalar uma atualização

Para downloads diretos compatíveis, **Sempre substituir** é a opção padrão, mesmo quando o app tem um atualizador próprio. Para deixar que um app aberto cuide da própria atualização, escolha **Ajustes → Geral → Apps que se atualizam sozinhos → Adiar durante a execução**. Algumas atualizações exigem o uso do atualizador do próprio app.

Downloads completos da App Store exigem o auxiliar em segundo plano. Se faltar autorização, ative o auxiliar e tente novamente. Alguns apps abrem na App Store. Se a região da loja de origem do app for diferente da região da sua conta, o DuoUpdater precisa da permissão de Acessibilidade para usar a lista de atualizações da App Store.

O Homebrew normalmente atualiza os apps instalados por meio de casks. Você pode usar o auxiliar para instalar pacotes compatíveis ou abri-los no Instalador do macOS.

## Ferramentas e hosts remotos

O painel de ferramentas agrupa os pacotes do Homebrew e outras ferramentas de linha de comando conforme o método de instalação. Em **Ajustes → Hosts remotos**, adicione um host Linux para verificar atualizações do APT ou DNF5 via SSH. Essas verificações mantêm os pacotes do sistema intactos.
