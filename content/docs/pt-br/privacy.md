<!-- title: Privacidade | summary: Saiba o que fica no Mac e quem recebe as solicitações de atualização. | order: 4 -->

O DuoUpdater não inclui SDK de análise de uso nem envia telemetria. Ele consulta atualizações diretamente com desenvolvedores e serviços como Apple, GitHub, Homebrew e xcodereleases.com. Uma solicitação pode revelar qual app você usa e em que versão.

## Atualizações do próprio DuoUpdater

`updates.duoupdater.app` fornece atualizações e notas de versão. Apenas as verificações de atualizações do próprio DuoUpdater entram na estimativa diária de instalações ativas. Elas incluem a versão do app, sem dados de conta, identificador do dispositivo ou lista de apps instalados.

O [serviço de atualizações de código aberto](https://github.com/jizhi0v0/duo-updater/blob/main/workers/appcast/src/index.ts) usa seu endereço IP em memória para selecionar um dos 65.536 grupos que mudam diariamente. O serviço mantém as estimativas diárias por versão e descarta os grupos. Ele não registra seu endereço IP. A Cloudflare gerencia a conexão e mantém registros próprios das solicitações.

## Dados de apps e contas

- **TestFlight.** Com as verificações ativadas e o Acesso Total ao Disco concedido, o DuoUpdater lê as compilações disponíveis e consulta os registros locais de conta para saber se você iniciou sessão na App Store. Essa informação fica no Mac. Se houver uma versão beta mais recente para iPhone ou iPad, o DuoUpdater poderá carregar na memória os dados de conta e sessão armazenados no cache do TestFlight e os cabeçalhos das solicitações correspondentes. Ele envia esses dados apenas para `testflight.apple.com` para verificar a compatibilidade da compilação.
- **GitHub.** O token que você salva tem prioridade. Se você não tiver salvo um token e a opção de usar fontes alternativas estiver ativada nos Ajustes, o DuoUpdater tentará usar `GITHUB_TOKEN`, `GH_TOKEN` e `gh auth token`. Ele envia o token apenas para `api.github.com`.
- **CleanShot X.** O DuoUpdater envia a chave de ativação apenas para `legit.maketheweb.io` para verificar o canal coberto pela sua licença. Ele exclui a chave dos registros e do cache HTTP em disco.
- **TablePlus.** O DuoUpdater lê a preferência por versões beta. Se houver um arquivo de licença, ele consulta a data que determina o direito a atualizações em uma cópia temporária do cache local do app. Esses dados ficam no Mac.
- **Xcode.** Se você iniciar sessão para baixar o Xcode, a página de início de sessão da Apple será aberta no DuoUpdater. A Apple recebe diretamente sua senha e o código de verificação. O DuoUpdater mantém os cookies de sessão nas Chaves e no próprio armazenamento de dados da web para fazer solicitações à Apple. Ele verifica a sessão a cada hora e pode tentar renová-la em segundo plano. Em **Ajustes → Xcode**, você pode desativar a renovação em segundo plano ou escolher **Encerrar Sessão e Apagar**.

O DuoUpdater guarda o token do GitHub que você salvou e a licença do Alcove nas Chaves locais, sem sincronização com o iCloud. Se você configurar a licença do Alcove, o DuoUpdater a usará com os dados de ativação para consultar o serviço de atualizações do Alcove. As páginas de fornecedores exibidas como notas de versão usam um armazenamento temporário de dados da web. Os ícones do Homebrew podem vir dos sites dos projetos ou dos avatares de organizações no GitHub. O download de um ícone pode revelar qual ferramenta está instalada.

As falhas de instalação são registradas no Mac. O período de retenção padrão é de 30 dias. Você pode consultar um relatório em **Ajustes → Diagnóstico** e decidir se deseja compartilhá-lo.

## Hosts remotos

Se você adicionar um host Linux, o DuoUpdater usará SSH para verificar pacotes do APT ou DNF5. Ele salva nas preferências locais o host, a porta e, se informado, o caminho do arquivo de identidade. O caminho indica ao SSH onde encontrar a chave. Você pode desativar as verificações em segundo plano para cada host. O app pede autorização antes de copiar a CLI para Linux. As verificações de pacotes não instalam nem atualizam pacotes do sistema.

## Este site

O [Vercel Web Analytics](https://vercel.com/docs/analytics/privacy-policy) mede as visitas com dados como URL, página de origem, localização aproximada, navegador e dispositivo. Ele descarta o identificador do visitante após 24 horas.

O [Vercel Speed Insights](https://vercel.com/docs/speed-insights/privacy-policy) mede o desempenho das páginas com dados que incluem URL, elemento da página afetado, dispositivo, tipo de conexão e país. Nenhum dos scripts precisa de cookies de terceiros. O site funciona com ambos bloqueados.
