<!-- title: O comando duo | summary: Liste apps, verifique atualizações e instale-as pelo Terminal. | order: 5 -->

O comando `duo` usa o mesmo mecanismo de atualização do app para Mac e compartilha com ele as listas de apps ignorados e versões puladas. Para compilá-lo com `make cli` a partir do repositório do código-fonte, você precisa do Xcode e de uma assinatura Developer ID.

## Verifique este Mac

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list` lista os apps e as ferramentas instalados sem acessar a internet. Nas verificações locais, apenas `duo check` aceita `--source`. Separe várias fontes com vírgulas, como em `sparkle,github`. Ambos os comandos aceitam `--include-hidden`.

A saída de `duo check --json` começa com a versão do esquema e o comando. Cada linha seguinte descreve um app ou uma ferramenta. Algumas linhas indicam que a verificação ficou incompleta.

## Instale e resolva problemas

```sh
duo install Cursor
duo doctor
duo backups
```

Substitua `Cursor` pelo nome de um app ou de uma ferramenta. Para atualizações da App Store, use o app para Mac. Se outra instalação estiver bloqueando a operação, aguarde até que ela termine. `duo doctor` verifica os requisitos de instalação e `duo backups` lista as cópias salvas.

## Verifique um host Linux

`duo remote check` consulta atualizações de pacotes via SSH. Informe `--host` e escolha entre `--existing` com o caminho absoluto da CLI no host remoto ou `--manifest` com o arquivo de manifesto local. Use `--source apt` ou `--source dnf5` para selecionar o gerenciador de pacotes.

`duo remote sync` exige `--host` e `--manifest` para copiar e verificar a CLI em uma operação separada. Nenhum dos dois comandos atualiza pacotes do sistema. Execute `duo help` para consultar a sintaxe completa.
