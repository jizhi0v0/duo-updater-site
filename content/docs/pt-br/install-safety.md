<!-- title: Segurança na instalação | summary: Veja o que é verificado, quando um app pode fechar e como guardar uma cópia para restauração. | order: 2 -->

## Guarde uma cópia antes de atualizar

**Os backups ficam desativados por padrão para novos usuários.** Ative-os em **Ajustes → Backups** antes de atualizar. Algumas atualizações também oferecem a opção de fazer um backup só daquela vez. O backup inclui apenas o app. Você precisa fazer backups separados dos documentos, ajustes e bancos de dados.

Encontre as cópias salvas no app ou com `duo backups`.

Sem um backup comum, as atualizações da App Store e do Homebrew tentam criar uma cópia temporária para recuperação em caso de interrupção. Ela é apagada quando a atualização é concluída com sucesso. A proteção vem ativada por padrão. Passe o ponteiro sobre o progresso do backup para ver o tipo de cópia. Para evitar cópias temporárias, desative **Ajustes → Backups → Proteção da instalação**.

## O que o DuoUpdater verifica

O DuoUpdater verifica a atualização novamente antes de instalá-la. Ao substituir um app diretamente, confere a identidade dele. Se conseguir identificar a arquitetura do executável principal, verifica se este Mac é compatível com ela.

- **Assinaturas de desenvolvedores.** O DuoUpdater normalmente verifica a assinatura de código, o identificador assinado do app e a equipe de desenvolvimento. Uma mudança de equipe exige uma verificação específica da transferência de responsabilidade.
- **Chaves de atualização e hashes.** Alguns apps usam uma chave de atualização confiável, como uma chave EdDSA do Sparkle. Para alguns apps sem assinatura do desenvolvedor, você pode permitir atualizações com um clique. Essas atualizações exigem que o hash SHA-256 do arquivo corresponda ao publicado pelo GitHub. A correspondência confirma a integridade do arquivo, mas não comprova quem o criou.
- **Pacotes de instalação.** O DuoUpdater verifica a assinatura do pacote PKG e o destino da instalação. Ele não verifica a arquitetura de processador dos executáveis contidos no pacote.

O DuoUpdater pode pedir confirmação quando uma atualização tiver a possibilidade de exigir uma nova licença. A decisão depende do feed de versões e do sistema de numeração de versões do app.

## Quando os apps são encerrados

Após uma atualização manual, por padrão, o DuoUpdater solicita que o app em execução seja encerrado e reaberto. O DuoUpdater nunca força o encerramento. Você pode desativar a reabertura automática em **Ajustes → Geral** e reiniciar o app por conta própria mais tarde.

As **Atualizações automáticas** ficam desativadas por padrão. Quando ativadas, geralmente aguardam o fechamento do app. Se você também permitir que um app específico seja atualizado enquanto estiver aberto, o DuoUpdater poderá baixar e verificar a atualização, solicitar que o app seja encerrado **antes** de substituí-lo e depois reabri-lo. Isso pode acontecer enquanto você trabalha. Se o app se recusar a encerrar, a atualização fica pendente.
