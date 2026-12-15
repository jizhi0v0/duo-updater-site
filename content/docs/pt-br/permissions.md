<!-- title: Permissões | summary: Veja quais permissões do macOS são necessárias para os recursos que você usa. | order: 3 -->

Você pode consultar seus apps e verificar a maioria das versões sem conceder acesso adicional. Confira o estado das permissões em **Ajustes → Diagnóstico**.

## Acesso Total ao Disco

Conceda essa permissão em **Ajustes do Sistema → Privacidade e Segurança → Acesso Total ao Disco** se precisar das verificações a seguir.

- **TestFlight.** Escolha quando verificar versões beta em **Ajustes → Geral**. Com a verificação desativada, o DuoUpdater pula essa etapa. Com a verificação ativada e sem a permissão, ele não consegue ler as compilações disponíveis. Compilações incompatíveis recebem um aviso separado. Para manter os resultados atualizados, o DuoUpdater pode abrir o TestFlight em segundo plano.
- **Clash Mi, CotEditor e Open Screen Sharing.** A permissão permite que o DuoUpdater leia o canal de atualização salvo. Sem ela, as verificações geralmente seguem as versões estáveis. O DuoUpdater ainda pode identificar uma versão de pré-lançamento do CotEditor pelo número da versão instalada.

## Instalação de apps

- **Gerenciamento de App** permite que o DuoUpdater substitua apps instalados fora da App Store. Se o macOS bloquear a substituição, conceda acesso em Privacidade e Segurança e tente novamente.
- **Auxiliar em segundo plano.** Para fazer downloads completos da App Store, autorize o auxiliar em **Ajustes do Sistema → Geral → Itens de Início de Sessão e Extensões**. Ele também pode instalar arquivos PKG compatíveis. Sem essa autorização, o pacote pode abrir no Instalador.
- **Acessibilidade** permite que o DuoUpdater use a lista de atualizações da App Store para apps com restrições regionais e feche janelas do Instalador. Downloads completos comuns dispensam essa permissão. O método experimental de atualização incremental também usa a permissão e fica oculto por padrão.

O DuoUpdater pode encerrar e reabrir apps sem acesso à Automação. O Homebrew pode pedir autorização separadamente para controlar um app quando um cask solicita que ele seja encerrado.

## Notificações

As notificações são opcionais. Elas podem avisar sobre atualizações, informar resultados e pedir que você encerre ou reabra um app. Para ver a contagem no ícone do Dock, ative os avisos nos ajustes de notificações do macOS.
