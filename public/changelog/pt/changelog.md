# Registro de alterações


## [4.0.6] - December 2026

**Summary:** A maintenance release. The application itself behaves exactly as it did in 4.0.5 - no new feature, no fix and no behaviour change is included. What changed is the publishing side: a GitHub release can no longer be left sitting unpublished, the notes attached to it are written in English, and every release is checked for version consistency before anything goes out. The Windows Package Manager (winget) manifest has been refreshed as well and is still under review upstream.

### What changed

**Fixed** **A published release could stay a draft on GitHub** - The publishing script created the GitHub release without an explicit title and without clearing the draft flag, so the download page could already point at a new version while GitHub had not actually published it. Publishing now always sets the title, publishes immediately, and reads back the draft state, the name and the publish time; if any of the three is wrong the run fails instead of reporting success.

**Changed** **The notes on the download channels are written in English** - The release notes attached to the GitHub release were carried over in Chinese. They are now written in English, like the rest of the English documentation, so an English reader no longer meets a whole page in a language they did not ask for.

**Changed** **Version consistency is checked before anything is published** - The version in the package manifest, the entry in the update history and the version in the winget manifest now have to agree, and the update history has to carry an entry for the version being shipped. A release that fails any of those checks stops before it reaches the download page.

**Changed** **The winget manifest is refreshed along with the release** - The manifest that describes this app to the Windows Package Manager had fallen behind the published version. It has been refreshed and re-checked against the published installer - address, size and checksum - and it passes winget's own manifest validation. The submission is still waiting for review in the upstream repository, so `winget install kizemo.AlphaFileManager` does not work yet; download from the website or from GitHub Releases in the meantime.

## [4.0.5] - December 2026

**Summary:** The English release notes no longer carry stray Chinese text. Two things had slipped into the English changelog: the whole entry for 3.10.1 was still written in Chinese, and two earlier entries used Chinese file names as their examples. The 3.10.1 entry has been written out in English, and the two examples now describe the file names in words instead of showing them.

### What changed

**Fixed** **The English changelog reads in English throughout** - The entry for 3.10.1 had been left in Chinese inside the English changelog, so an English reader met a whole section in a language they had not asked for; two earlier entries also used Chinese file names as their examples. The 3.10.1 entry now reads in English and carries the same set of extension changes as before, and the two examples now describe the file names in words rather than showing them.

## [4.0.4] - December 2026

**Summary:** The "set target" entry in the personal profile panel's right-click menu can be clicked again - the panel is a hover panel, but its right-click menu is drawn outside it, so moving the pointer towards the menu counted as leaving the panel and the panel closed, taking the menu with it. The panel now holds on while its own menu is open. The Locations page now shows the personal folders with the same meaning-carrying icons as the sidebar (home, pictures, videos, music), and each of them can be customised from its own right-click menu.

### What changed
**Added** **The personal folders on the Locations page now carry the same icons as the sidebar** - The icons on the Locations page were worked out from the path and the file extension, and the personal folders are real folders on disk, so every one of them ended up with the same generic folder icon: pictures, videos and music were impossible to tell apart. Each personal folder now brings the icon it has in the sidebar and on the start page, and a folder you gave an icon of your own keeps that icon.

**Added** **Personal folders on the Locations page can be customised** - Right-clicking a personal folder on the Locations page now opens the same editing dialog the sidebar's personal profile panel uses: the name, the folder it points at and the icon can all be changed there, and the change is the one the whole app sees. A personal folder can also be removed from there.


**Fixed** **"Set target" in the personal profile menu can be clicked again** - The personal profile panel is a hover panel, and the right-click menu that belongs to it is drawn as a separate piece of the desktop rather than inside the panel. Moving the pointer from the panel towards the menu counted as leaving the panel, so the panel closed and the menu went down with it before the menu entry could be reached. The panel now holds on for as long as its own menu is open, and closes as soon as the menu is done.

## [4.0.3] - December 2026

**Summary:** The in-app update button now does something when it is pressed. The update channel's own web page was not on the list of addresses the app is allowed to open, and the refusal was swallowed, so "view release" and "see all releases" looked like dead buttons. Failures in the download path are reported instead of vanishing, and the app log now records what the updater is doing.

### What changed

**Fixed** **The update buttons now respond** - The update channel lives on the app's own web site, but that address was missing from the list of links the app is allowed to open, so every button that led there was refused. The refusal was not reported anywhere, which is why pressing the button looked like nothing had happened. The address is now allowed, and a refusal that still happens is shown to the user instead of passing unnoticed.

**Fixed** **A failed update download is now reported** - The step that starts listening for download progress sat outside the error handling, so a failure there ended the attempt without a word. Every step of the download is now covered, the progress listener and the placeholder progress bar are always cleaned up, and the reason is shown on screen.

**Changed** **The app log now records the download** - The command that fetches the installer wrote nothing to the log, so a failed download left no trace at all. It now logs the request, the outcome and the reason for a refusal, which is what makes an update problem diagnosable after the fact.

## [3.22.0] - November 2026

**Resumo:** A pesquisa global agora pesquisa exatamente os discos na nuvem que você marcou. Cada entrada do índice da nuvem passa a registrar de qual disco veio, e os resultados são filtrados pelos discos marcados no momento da busca - desmarcar um disco passa a valer na hora, mesmo que uma reconstrução tenha falhado no meio do caminho. Depois desta atualização o índice da nuvem é reconstruído uma vez, porque o formato guardado agora inclui a qual disco cada entrada pertence.

### What changed

**Corrigido** **Só são pesquisados os discos que você marcou** - O índice de pesquisa da nuvem não registrava de qual disco cada entrada vinha, então ao responder uma busca o aplicativo não conseguia dizer se aquele disco continuava marcado. Se uma reconstrução falhasse pela metade, entradas de um disco que você desmarcou ainda podiam aparecer nos resultados. Agora cada entrada carrega o seu disco, e os resultados são filtrados pela sua seleção atual enquanto a busca acontece - desmarcar um disco o faz sumir da busca imediatamente, sem esperar a próxima reconstrução. O índice dos seus próprios discos não é tocado, então eles não precisam ser escaneados de novo.

**Corrigido** **Uma reconstrução da nuvem que falhou é refeita uma vez, não a cada troca de página** - Quando uma reconstrução falhava, a visita seguinte a *Configurações* -> *Busca* já a executava de novo. Como *Busca* e *Remoto* compartilham a mesma rotina, uma falha podia fazê-la rodar duas vezes. Agora ela roda uma vez só; se essa nova tentativa falhar também, o botão de reconstruir em *Configurações* -> *Busca* está lá para você fazer na mão.

**Alterado** **O índice da nuvem é reconstruído uma vez depois desta atualização** - O formato guardado do índice de pesquisa da nuvem agora inclui a qual disco cada entrada pertence, então o índice que você já tem não pode ser lido pela nova versão. O aplicativo o reconstrói para você na primeira vez que você abrir as configurações de busca ou remoto. Isso percorre uma vez os discos que você marcou e consome chamadas de API do disco na nuvem; discos não marcados não são percorridos, e o índice dos seus próprios discos permanece intacto.

## [3.21.1] - November 2026

**Resumo:** O remate da ronda dos discos em nuvem. Em *Configurações* -> *Pesquisar*, o indicador de indexação agora pertence ao disco em que carregou mesmo, em vez de se acender em todos ao mesmo tempo, e desaparece logo que essa reconstrução termina. Uma reconstrução que falhou com a página fechada é tentada de novo da próxima vez que a abrir.

### What changed

**Corrigido** **O estado de indexação já não se entranha nos outros discos** - Ao reconstruir o índice na nuvem de um disco em nuvem, *A indexar discos na nuvem* aparecia em todos os discos da lista, e o texto ficava mesmo depois de desmarcar um disco. Agora cada linha diz se *esse* disco faz parte da reconstrução em curso; as restantes linhas mantêm o botão normal. Os discos que deixou de fora da busca global já não mostram botão de reconstrução nenhum, por isso não há nada que se preste a engano. As reconstruções continuam a correr uma de cada vez.

**Corrigido** **Uma reconstrução na nuvem falhada é repetida quando volta** - O índice na nuvem é reconstruído em bloco, para o conjunto todo, pelo que uma reconstrução que falhasse a meio o podia deixar descompassado das suas caixas de seleção. Quando isso acontece, a visita seguinte a *Configurações* -> *Pesquisar* volta a lançar a reconstrução sozinha, pelo que os discos desmarcados deixam de aparecer nos resultados sem ter de carregar em seja o que for.

## [3.21.0] - November 2026

**Resumo:** A ronda dos discos em nuvem ficou mais arrumada. Os botões de *Adicionar disco na nuvem* mostram agora qual fornecedor escolheu, *Configurações* -> *Pesquisar* lista os seus discos em nuvem agrupados por fornecedor, para que decida o que participa da busca global, e ao remover um disco em nuvem já não pisca uma janela de consola preta. O OneDrive fica de pausa por agora - saiu da interface por enquanto e pode ser ligado mais tarde sem ser reconstruído.

### What changed

**Adicionado** **Os botões de *Adicionar disco na nuvem* mostram agora qual escolheu** - Ao escolher *Baidu Netdisk*, *Quark Netdisk* ou *Aliyun Drive*, esse botão fica marcado, pelo que vê de relance qual fornecedor está prestes a adicionar. O botão que escolheu fica marcado até escolher outro ou fechar o painel.

**Adicionado** **Os discos em nuvem são agora listados por fornecedor em *Configurações* -> *Pesquisar*** - A parte *Pesquisa na nuvem* das definições de *Pesquisar* agrupa agora os seus discos em nuvem por fornecedor - *Baidu Netdisk*, *Aliyun Drive*, *Quark Netdisk* e qualquer tipo de disco em nuvem que seja adicionado mais tarde. Debaixo de cada fornecedor marca as ligações que devem participar da busca global, e o índice de pesquisa é reconstruído por si. Um fornecedor a que ainda não se ligou continua a aparecer, para que veja que tipos de disco em nuvem a aplicação conhece.

**Corrigido** **Remover um disco em nuvem já não pisca uma janela de consola preta** - Ao remover um disco em nuvem, abria-se por um instante uma janela de consola preta no ambiente de trabalho. A ferramenta que restringe as credenciais guardadas à sua própria conta do Windows passa agora a correr sem abrir janela, pelo que remover um disco em nuvem voltou a ser silencioso.

**Alterado** **O OneDrive fica de pausa por agora** - A opção do OneDrive sai, por enquanto, da lista *Adicionar disco na nuvem*. Tudo o que o OneDrive precisa continua no seu lugar atrás de um único interruptor, por isso pode voltar mais tarde sem ser reconstruído, e as ligações que já tem ficam como estão.

## [3.20.1] - November 2026

**Resumo:** Agora criar pastas no OneDrive funciona mesmo. O aplicativo enviava a nova pasta num formato que a unidade não aceita, e cada tentativa era recusada com HTTP 400 sem criar nada. Agora o pedido é enviado do jeito que a unidade espera.

### What changed

**Corrigido** **Criar uma pasta no OneDrive falhava com HTTP 400** - O aplicativo marcava a nova pasta com um tipo que a Microsoft não aceita nesse pedido; a unidade recusava cada tentativa e a pasta nunca era criada. Agora a pasta é criada, e se der outro erro o aplicativo mostra o erro que a própria unidade informou.

## [3.20.0] - November 2026

**Resumo:** O OneDrive já não é apenas de leitura. A ligação adicionada na 3.18.0 também passa a escrever na unidade: enviar um ficheiro, criar uma pasta, renomear e eliminar, tal como nas outras unidades de rede. O início de sessão passa a pedir acesso de leitura e escrita, e *Testar ligação* finalmente reconhece a sessão com que já iniciou sessão.

### What changed

**Adicionado: O OneDrive já escreve na unidade** Enviar ficheiros, criar pastas, renomear e eliminar passam a valer mesmo na unidade; o que é eliminado vai para o lixo e não desaparece de forma permanente. Uma pasta nova nunca substitui uma pasta com o mesmo nome - nesse caso a aplicação recusa o nome.
**Adicionado: Os ficheiros grandes também podem ser enviados** Até 250 MB num só pedido; acima disso, em blocos de 5 MB, com a quantidade já enviada a ser mostrada.
**Adicionado: *Testar ligação* usa a sessão que já tem** Antes dizia que faltavam credenciais mesmo com o formulário a indicar *autorizado*. Agora usa a sessão guardada, renova sozinho o token expirado e só reporta credenciais em falta quando não há mesmo sessão.
**Adicionado: As sessões anteriores continuam a funcionar** As sessões criadas antes desta versão continuam a renovar-se, a ler, a descarregar e a ser indexadas. Para escrever é preciso iniciar sessão mais uma vez, porque a Microsoft só concede o acesso alargado no momento da autorização.
**Corrigido: A coluna *Espaço disponível* da lista de *Locais* está agora alinhada com as outras.** O texto dessa coluna ficava colado ao topo da sua célula, enquanto as outras colunas o mostravam ao centro, e as linhas ficavam irregulares. Agora a coluna centra o texto na vertical, como as outras.

## [3.18.0] - November 2026

**Resumo:** O OneDrive já pode ser ligado como quarto disco em nuvem: nas *Configuração*, ele aparece sob o título *Adicionar disco na nuvem*, ao lado de *Baidu Drive*, *Quark Drive* e *Aliyun Drive*. A sessão é iniciada no navegador do sistema com a sua conta Microsoft, não há nenhum token para copiar à mão, e a sessão fica no armazenamento cifrado de credenciais da própria aplicação. Esta versão é só de leitura: você pode percorrer pastas, ler e baixar arquivos e incluir a conexão na pesquisa global, mas ainda não pode enviar arquivos, criar pastas, renomear nem apagar.

### What changed

**Adicionado: OneDrive já é o quarto disco em nuvem** Nas *Configuração*, sob o título *Adicionar disco na nuvem*, há agora quatro botões: *Baidu Drive*, *Quark Drive*, *Aliyun Drive* e *OneDrive*. Ao escolher *OneDrive*, o formulário de conexão se abre e pede o client id da sua própria aplicação do Azure, aquela que você registrou no Microsoft Entra para o OneDrive. A aplicação não traz nenhum client_id: esse id é você quem escreve.
**Adicionado: OneDrive faz o login no seu próprio navegador** Ao iniciar o login, a página de login da Microsoft abre no navegador padrão do sistema, e é lá que você entra com a sua conta Microsoft. O resultado é recebido pelo aplicativo em um endereço de loopback local desta máquina - *http://localhost* com uma porta aleatória -, então não há token nem código para copiar à mão, nem nada para colar no formulário. O login usa PKCE, e à Microsoft só são pedidos permissão de leitura de arquivos e login offline (*Files.Read* e *offline_access*); nenhum client secret é usado em momento algum.
**Adicionado: A sessão do OneDrive fica no armazenamento cifrado de credenciais da aplicação** Terminada a autorização, a sessão é gravada no armazenamento de credenciais da aplicação, cifrada com Windows DPAPI, e fica nesta máquina. O token em si não é devolvido para a interface: o formulário só diz se está autorizado e quando a sessão expira.
**Adicionado: A conexão do OneDrive pode ser testada antes** O botão de testar a conexão pergunta ao OneDrive se essa conta chega. Se não chegar, você descobre aqui, em vez de descobrir ao abrir uma pasta.
**Adicionado: Os arquivos do OneDrive também são encontrados pela pesquisa global** Como nos seus outros discos em nuvem, você pode marcar *Incluir na pesquisa global* na conexão do OneDrive; os arquivos desse disco são indexados e aparecem nos resultados ao lado dos seus arquivos locais. O índice só é reconstruído quando você pede - *Configuração* -> *Pesquisa Global* -> *Reconstruir índice da nuvem* -.
**Adicionado: O que o OneDrive faz e o que não faz nesta versão** Listar pastas, ler um arquivo e baixá-lo para uma pasta local, isso funciona. Enviar arquivos, criar pastas, renomear e apagar não existem nesta versão; e as imagens do OneDrive ainda não têm miniatura, continuam mostrando o ícone normal de arquivo.

## [3.17.0] - November 2026

**Resumo:** Agora os arquivos dos seus discos em nuvem podem ser encontrados com a busca global do aplicativo - você decide, conexão por conexão, se ela participa, então nada sai para a rede sem você perceber. Um disco em nuvem que você adiciona já vem com o próprio nome preenchido, e um favorito pode receber um nome só dele no menu, sem mexer no arquivo ou na pasta reais que estão por trás.

### What changed

**Adicionado: Os arquivos de discos em nuvem já são encontrados pela busca global** A busca global percorria antes apenas suas unidades locais, então um arquivo no Baidu Netdisk, Quark Netdisk ou Aliyun Drive nunca era candidato. Ao adicionar um disco em nuvem, você agora pode marcar *Incluir na busca global*, e os arquivos desse disco são indexados e aparecem nos resultados ao lado dos seus arquivos locais. A decisão é por conexão, e a caixa começa desmarcada: colocar uma unidade no índice significa sair para a rede e consumir a cota de API daquela unidade, e essa decisão a aplicação não deve tomar por você. O índice só é reconstruído quando você pede - *Configurações* -> *Busca global* -> *Reconstruir índice da nuvem* -, assim o aplicativo nunca percorre um disco em nuvem por conta própria. Se uma unidade não puder ser lida naquele momento, isso é relatado e as demais conexões são indexadas como sempre.
**Adicionado: Um disco em nuvem que você adiciona já começa com o próprio nome** Ao adicionar um disco em nuvem, o campo de nome costumava ficar vazio, então cada unidade precisava ser nomeada à mão. Agora o nome do provedor é preenchido para você - *Baidu Netdisk*, *Quark Netdisk* ou *Aliyun Drive* -, e você pode alterá-lo se preferir chamar a unidade de outro jeito. Renomear uma conexão que já existe não é afetado: o nome que você deu é mantido.
**Adicionado: Um favorito pode ter um nome só dele** Os favoritos eram mostrados com o nome do arquivo ou da pasta atrás deles, e nem sempre é o nome que você quer ver no menu. Agora você pode dar a um favorito um nome de exibição próprio, ao adicioná-lo ou depois por *Editar nome de exibição* no menu do cartão. Só o nome no menu muda: o arquivo e a pasta atrás mantêm seus nomes reais, e o favorito continua abrindo o mesmo lugar.

## [3.16.1] - November 2026

**Resumo:** O Aliyun Drive já pode ser conectado de dentro do aplicativo: uma janela de login abre dentro do aplicativo, você escaneia o código QR com o celular e a unidade passa a ser um painel que dá para explorar e ler. Ela não é mais somente de leitura: você pode criar pastas, enviar arquivos, excluí-los e renomeá-los na unidade, do mesmo jeito que faz com seus outros discos em nuvem. As imagens da unidade mostram uma miniatura, tanto na visualização em miniatura quanto na visualização em lista, e clicar em um arquivo seleciona apenas aquele arquivo, mesmo quando a pasta tem vários arquivos com o mesmo nome, e uma unidade que não pode ser lida agora avisa isso em vez de ficar quieta sem fazer nada.

### What changed

**Adicionado: O Aliyun Drive pode ser adicionado como terceiro provedor de disco em nuvem.** Na aba *Netdisks* de *Remote* dentro das configurações, *Add netdisk* agora oferece *Aliyun Drive* ao lado de *Baidu Netdisk* e *Quark Netdisk*. Uma janela de login abre dentro do aplicativo, escanear o código QR com o celular basta, e a sessão fica guardada no cofre de credenciais criptografado do próprio aplicativo: não há token para copiar na mão. Depois de salva, a conexão se comporta como qualquer outra conexão remota: a unidade é listada com seus nomes reais de arquivo, e um arquivo pode ser lido para dentro de uma pasta local.
**Adicionado: O Aliyun Drive agora também escreve na sua unidade.** Além de listar uma pasta e ler um arquivo, o provedor cria pastas, envia arquivos, os exclui e os renomeia. Mover para outra pasta e compartilhar continuam fora de cena: o aplicativo não oferece nenhum dos dois para nenhum disco em nuvem. A unidade do cofre é reconhecida, mas não é destrancada.
**Corrigido: O Aliyun Drive não fica mais vinte segundos pendurado e depois avisa que a conexão caiu.** O gateway na frente do Aliyun Drive só envia o corpo de uma resposta quando o pedido pede conteúdo comprimido com gzip. Sem esse cabeçalho de pedido ele respondia apenas com os cabeçalhos, segurava o corpo por cerca de vinte segundos e depois cortava a conexão, o que chegava até você como *a conexão com o Aliyun Drive foi interrompida*. O cliente HTTP agora negocia gzip como deve, então listar uma pasta leva milissegundos em vez de estourar o tempo limite.
**Corrigido: Uma falha remota agora é contada com palavras que combinam com a unidade em que aconteceu.** A mensagem reserva exibida quando um disco em nuvem não pode ser alcançado citava um provedor fixo. Agora ela cita o provedor que realmente falhou, então um problema do Aliyun Drive não fala mais de outra unidade.
**Corrigido: Um celular conectado aparece na árvore de pastas, e o trilha de navegação leva até ele.** O caminho de um celular no espaço de nomes do shell do Windows não pode ser dividido pelo front-end: ele contém separadores que não são separadores de diretório, e por isso os níveis dentro do celular eram achatados em uma entrada vaga *Dispositivo*. Agora a hierarquia é pega do próprio shell, um nível por vez: a árvore mostra as raízes de dispositivo que nem têm letra de unidade, e a barra de endereço desce pelos nomes reais de cada nível.
**Corrigido: O código QR de login agora é lido pelos leitores de tela.** A imagem não tinha nenhuma descrição, então era tratada como decoração e os leitores de tela passavam por ela em silêncio. Agora ela tem uma descrição e é anunciada como qualquer outro elemento com nome.
**Adicionado: As imagens de um disco em nuvem do Aliyun Drive agora mostram uma miniatura.** Antes, as miniaturas eram geradas lendo a imagem do disco, e um arquivo em um disco em nuvem não tem caminho de disco, então nenhuma imagem de um disco em nuvem podia ter pré-visualização. Agora o aplicativo pede a imagem ao próprio disco em nuvem, baixa os bytes por conta própria e monta a miniatura a partir do que recebe - exatamente do mesmo jeito que uma imagem local é tratada -, de modo que um link que expira ou que recusa um carregamento direto já não consegue quebrar a pré-visualização. As miniaturas remotas ficam em uma pasta de cache só delas, então nunca se misturam com as locais. Hoje o Aliyun Drive é o disco em nuvem que consegue servir imagens assim; o Baidu Netdisk e o Quark Netdisk mantêm o ícone de arquivo comum.
**Corrigido: As imagens remotas agora mostram uma miniatura também na visualização em miniatura (grade).** Só a visualização em lista mostrava as imagens remotas; a visualização em grade ficava vazia mesmo quando o aplicativo já tinha buscado a imagem. O tamanho que a grade pedia oscilava entre alguns valores muito próximos, e cada oscilação contava como uma imagem diferente, então nenhuma delas era reaproveitada; agora o tamanho é arredondado para degraus fixos. Uma pré-visualização que falhou uma vez também era tratada como resposta final e nunca era tentada de novo, e uma rodada interrompida deixava para trás as marcas de "em andamento", de modo que a rodada seguinte nem começava. As três coisas foram corrigidas: a visualização em grade mostra as imagens remotas, uma pré-visualização que falhou é tentada de novo algumas vezes, e trocar de pasta não bloqueia mais a rodada seguinte.
**Corrigido: Um disco em nuvem que não pode ser lido agora avisa isso em vez de não fazer nada.** Quando a unidade não podia ser lida, o aplicativo voltava silenciosamente para a pasta padrão, então clicar numa conexão remota parecia não ter acontecido nada - nem conteúdo, nem mensagem. Agora o erro fica onde aconteceu: o painel mantém a conexão aberta e mostra o motivo ao lado.
**Corrigido: Clicar em um arquivo de um disco em nuvem não seleciona mais dois arquivos.** Uma pasta de um disco em nuvem pode conter vários arquivos com o mesmo nome, mas todos recebiam o mesmo caminho, porque um caminho é montado a partir da pasta pai mais o nome do arquivo. O aplicativo comparava esse caminho ao decidir o que estava selecionado, então clicar em um deles acendia os dois. Agora cada entrada remota tem uma identidade própria, vinda da unidade, e a seleção compara essa identidade: exatamente o arquivo em que você clicou é o que fica selecionado. Renomear, excluir ou copiar vários arquivos de uma pasta do disco em nuvem de uma vez ainda funciona pelo nome do arquivo, então dois arquivos que compartilham o nome ainda não são distinguidos por essas ações.
**Alterado:** **O título de disco em nuvem no painel flutuante das conexões remotas já não traz uma fileira de botões para adicionar.** Ao passar o mouse sobre *Remoto* na barra lateral, o título de disco em nuvem mostrava três botões ao lado - *Adicionar disco em nuvem*, *Quark Netdisk* e *Aliyun Drive*. Agora eles sumiram: o painel existe para abrir as conexões que você já tem, enquanto as novas são adicionadas em *Configurações*, em *Remoto*, onde os três discos em nuvem ficam juntos. A seção *Conexão remota* mantém o próprio botão de adicionar.
## [3.15.0] - November 2026

**Resumo:** Um celular ou um pendrive que você liga no computador agora aparece em *Locais*, e abrir um deles pelo explorador de arquivos do Windows leva você para dentro do aparelho em vez de te deixar numa página vazia.

### What changed

**Corrigido: um celular ou um pendrive conectado agora aparece em *Locais*.** *Locais* listava antes só as unidades que o Windows informa como volumes de disco comuns. Um celular conectado por MTP não é um volume desses, então ele nunca aparecia, e um pendrive também podia ficar de fora enquanto o Windows ainda não tinha informado o tamanho dele. Agora a lista de dispositivos é montada pelo próprio shell do Windows, então um celular conectado aparece com o próprio nome, e unidades que não informam tamanho não são mais descartadas. Celulares e pendrives conectados ficam reunidos na seção *Dispositivos*.

**Corrigido: abrir um celular pelo explorador de arquivos do Windows agora abre o celular.** Quando o Alpha File Manager é definido como o gerenciador de arquivos padrão, dar dois cliques em um celular no Windows entregava o caminho ao explorador do Windows, e o aplicativo já tinha jogado esse caminho fora, então sobrava apenas a página *Locais*. Agora o caminho é guardado e aberto dentro do aplicativo, e as pastas dentro do celular podem ser percorridas como qualquer outra pasta.

**Adicionado: um dispositivo pode ser devolvido ao explorador de arquivos do Windows.** Se um dispositivo não pode ser aberto dentro do aplicativo, a mensagem que avisa isso agora oferece abrir o aparelho no explorador de arquivos do Windows, então você nunca fica parado na mão.

**Corrigido: um dispositivo que não pode ser lido não esvazia mais a página *Locais* inteira.** As unidades e os dispositivos conectados agora são buscados lado a lado, então um dispositivo que não responde não impede mais que as unidades apareçam.

## [3.14.1] - November 2026

**Resumo:** O Focus Sync pode de novo colocar a pasta que você está vendo nas caixas de diálogo «Abrir» e «Guardar como» de outros programas, e o arquivo de instalação agora traz o assistente que pertence a esta versão em vez de um antigo.

### What changed

**Corrigido: o Focus Sync volta a preencher as caixas de diálogo de abertura e gravação de outros programas.** A verificação que decidia se uma pasta podia ser entregue a outro programa tinha ficado restritiva demais, então qualquer tentativa era recusada e a pasta que você estava vendo nunca chegava à caixa de diálogo. As pastas que existem mesmo no disco passam de novo, e a pasta é entregue assim que você entra nela, de modo que a próxima caixa de diálogo de abertura ou gravação já começa no lugar certo.

**Corrigido: o Focus Sync não enche mais o registro com a mesma linha sem parar.** O assistente respondia à sua própria verificação de integridade escrevendo uma nova linha no registro toda vez que era consultado, o que fazia o registro crescer por si só e empurrava para fora de vista as mensagens que importam. A verificação de integridade agora fica em silêncio, e apenas os eventos reais são registrados.

**Corrigido: o arquivo de instalação traz agora o assistente atual em vez de um antigo.** O instalador continuava distribuindo o assistente de uma compilação anterior, de modo que instalá-lo devolvia o comportamento anterior à máquina. O arquivo de instalação contém agora o assistente que pertence a esta versão, e o instalador substitui por ele a cópia que está na sua pasta de dados do usuário.

**Corrigido: o Focus Sync mantém seus diagnósticos legíveis e para de entregar pastas que não estão no disco.** A verificação de integridade rodava a cada quinze segundos e empurrava o registro para o lado, de modo que as entradas de que você precisava saíam do campo de visão. A verificação de integridade não participa mais dos diagnósticos, e as pastas que só existem em um lugar virtual - uma conexão de disco de rede, por exemplo - não são mais entregues ao assistente como se fossem pastas normais.

**Corrigido: A mesma pasta não é mais colocada duas vezes numa caixa de diálogo.** O assistente podia definir a pasta da caixa de diálogo duas vezes: uma quando o aplicativo dizia qual pasta você estava vendo, e outra quando a caixa de diálogo abria por si só. Agora a pasta é definida uma única vez. Se você muda para outra pasta ou move a caixa de diálogo com a mão, a sincronização continua como antes.

## [3.14.0] - November 2026

**Resumo:** Agora você pode conectar o Quark Netdisk junto com o Baidu Netdisk - adicione-o pela aba de disco de rede em *Configurações* em *Remoto*, entre uma vez na janela embutida e navegue, baixe e copie como no Baidu Netdisk.

### What changed

**Adicionado: o Quark Netdisk pode ser adicionado como segundo provedor de disco de rede.** Na aba *Disco de rede* de *Configurações* em *Remoto*, a seção *Adicionar disco de rede* oferece *Baidu Netdisk* e *Quark Netdisk*. Escolha um deles e a janela de login abre na hora dentro do aplicativo. Depois que o login termina, uma caixa de diálogo pede o nome da conexão, a pasta local e o diretório inicial, avisa que você entrou e, ao salvar, a conexão é adicionada. A conexão salva se comporta como qualquer outra conexão remota: listar a pasta raiz, entrar em subpastas, baixar um arquivo para o computador, copiar um arquivo remoto para uma pasta local e reencontrá-lo depois de reiniciar. Uma conexão do Quark e uma do Baidu podem coexistir sem se atrapalhar e, quando a sessão salva expira, o aplicativo avisa que é preciso entrar de novo em vez de falhar em silêncio.

**Alterado: a página de configurações remotas agora começa pelas abas.** A introdução que ficava acima das abas *Disco de rede* e *Conexões remotas* foi movida para dentro das próprias abas: a aba de disco de rede explica o que é uma conexão de disco de rede e a aba de conexões remotas explica os outros tipos de conexão.

**Corrigido: voltar a copiar um arquivo de uma pasta de disco de rede.** Ao clicar com o botão direito em um arquivo de uma pasta de disco de rede, *Copiar* aparece de novo e, ao colar em uma pasta local, o arquivo vai para lá em vez de nada acontecer.

## [3.13.7] - November 2026

**Resumo:** o aplicativo agora avisa quando um atalho de teclado já pertence ao Windows ou a outro programa - assim, um comando que nunca executava sem explicação deixa de ser um mistério.

### What changed

**Adicionado: atalhos de teclado já ocupados por outro programa agora são sinalizados.** Uma combinação como `Ctrl+Shift+P` pode ter sido registrada em nível de sistema por outro programa antes mesmo de o Alpha File Manager vê-la. A tecla é então engolida pelo sistema operacional, o comando simplesmente não executa e nada na tela explica o motivo. A lista de atalhos em *Configurações* agora compara cada atribuição com o sistema operacional e marca as que já estão ocupadas; o editor de atalhos exibe o mesmo aviso enquanto você grava uma nova combinação. As atribuições padrão não mudam e um aviso nunca impede a gravação - ele informa que a tecla só funciona enquanto o outro programa não estiver em execução.

## [3.13.6] - November 2026

**Summary:** The address bar no longer goes blank without a word, and an extension the app would refuse can no longer reach you inside a package.

### What changed

- **Fixed** **The address bar no longer goes blank without saying why** - When the backend returned a directory listing without an entry list, the address bar called `.filter()` on it and threw. That call chain is fire-and-forget, so the failure was swallowed: no error code, no message, just an empty suggestion list while you type a path. Such a payload is now treated as a failed listing, and the address bar falls back to listing the current folder, so suggestions keep coming.
- **Fixed** **Focus Sync can no longer install silently dead** - The app refuses an extension that breaks its sandbox rules, and it refuses it before the extension ever runs: no window, no notification, the feature simply is not there. The check meant to catch this was skipped, because it looked for its scanner inside the source tree - a packaged install does not have one. The check now runs where the code actually is, and every build is verified before it is packaged, so an extension the app would refuse never reaches a user.

## [3.13.5] - November 2026

**Summary:** The focus-sync helper no longer starts on its own at logon - it now belongs to Alpha File Manager and lives exactly as long as the app does. An upgrade also stops the old logon task for good, even when the old helper is running at that moment.

### What changed

- **Fixed** **The focus-sync helper no longer keeps running after Alpha is closed** - The helper used to be started by a logon task and stayed resident, holding its port and watching windows even while Alpha was not open. Alpha now starts it and stops it again, so the helper is alive exactly while the app is.
- **Fixed** **An upgrade no longer leaves the old logon task behind** - The task was removed only after the new helper had been deployed, so a failed deployment left it registered and it could bring the old helper back a minute later. The task is now removed before the helper files are touched, and the installer waits for the old process to exit before replacing its files.

## [3.13.4] - November 2026

**Summary:** Signing in to Baidu Netdisk now happens inside the app, and four defects found while verifying the previous build are fixed: a stale session could be taken for a fresh sign-in, *Test connection* claimed a password had been refused when nothing had been checked, a deleted file only left the listing after pressing *Refresh*, and creating a folder on Baidu Netdisk was rejected by the server because the request carried no form body.

### What changed

- **New** **Baidu Netdisk can be signed in inside the app** - *Use the embedded window to sign in* opens the real Baidu login page in a built-in browser window; scanning the QR code there is enough, the session is picked up automatically and no cookie has to be copied by hand.
- **Fixed** **A stale session is no longer taken for a fresh sign-in** - Each attempt starts from a clean cookie jar, a sign-in that hands back the same session as the one before is refused, and a session the server already treats as signed out is rejected instead of being stored.
- **Fixed** **Saving without a signed-in session is refused** - The form points at *Sign in inside the app* instead of saving an entry that answers every request as signed out, and a sign-in that ends badly (window closed, timed out, session unreadable) now raises a toast instead of leaving one grey line of text.
- **Fixed** ***Test connection* no longer claims the password was refused** - With no stored credential the check reports a missing credential, and the backend's own message appears under the outcome, so a timeout, an expired session and a refused credential no longer read alike.
- **Fixed** **Deleting a remote entry updates the listing immediately** - The entries are removed from the listing before the refresh runs, so the change is visible without pressing *Refresh*.
- **Fixed** **Creating a folder on Baidu Netdisk no longer fails with a protocol error** - The request put every parameter in the query string and sent an empty body, which the server answered with a parameter error; the request now sends a proper form body and a new remote folder is created on the drive itself.
- **Fixed** **A failed remote *New folder* no longer leaves the dialog stuck** - The *Create* button is re-enabled when the operation fails and the dialog stays open for another attempt.
- **Added** **Remote operations now leave traces in the log** - *List*, *Delete* and *Create folder* each log a begin/done pair with the connection, the path, the entry count and the elapsed time.

## [3.13.0] - November 2026

**Summary:** Baidu Netdisk is now a remote connection you can browse like any other server, and the places you reach a remote server from have been rebuilt around that. *Settings* splits net disks and remote connections into two tabs, the dashboard lists the connections you have saved, and the *Locations* page groups everything - volumes first, then net disks, then remote connections.

### What changed

- **New** **Baidu Netdisk can be browsed as a remote connection** - A *Baidu Netdisk* entry joins the remote family next to FTP and SFTP: add it from the cloud icon in the sidebar, give it the cookie of a signed-in session, and the file list opens the disk's own directory tree - listing, creating a folder, renaming, deleting and downloading all go through to the drive rather than to a local folder. The protocol has no host or port of its own - the host is fixed to `pan.baidu.com` over HTTPS and the agent is always a direct connection - so only the cookie is asked for.
- **New** **Settings separates net disks from remote connections** - The *Remote* page in *Settings* is split into two tabs, *Net disk* and *Remote connection*. A connection is filed under the second tab unless its protocol is a net disk, and *Trusted hosts* is shown only where it applies. The *Add connection* page was split the same way and opens on the net disk tab.
- **New** **The dashboard lists the connections you have saved** - The dashboard's *Net disk & remote connections* card now lists the servers you have configured by name instead of sending you to the settings page. Clicking one opens it in the navigator, and the empty state still offers the way to add one.
- **New** **The *Locations* page groups what you can reach** - *Locations* used to be a flat list of volumes. It now has three groups: volumes first, then net disks, then remote connections. A group with nothing in it is not shown at all - no heading, no empty row - so a machine with no net disk configured shows just its volumes.
- **Changed** **The sidebar's cloud icon is the one way in** - The permanent *+* under the cloud icon is gone; the cloud icon's own panel now lists the net disk and remote connection groups and is where *Add connection* lives.
- **Fixed** **The navigator no longer stalls while a global search is running** - The disk I/O of a search submission held the state write lock, so the window's message pump could stop and the navigator would briefly report *not responding*. The I/O now runs off the lock and the status and cancel commands are asynchronous.

## [3.12.2] - November 2026

**Summary:** *Reveal* on a shortcut now opens the folder its target actually lives in, and the three system dialogs that used to interrupt it are gone. The visual-effects defaults in *Settings* now match the specification sheet.

### What changed

- **Fixed** **Revealing a shortcut opens the target's folder** — *Open file location* on a `.lnk` used to do nothing whenever the shortcut pointed at a file rather than a folder: the target was only resolved for folder targets, and when resolving failed the `.lnk` itself was handed to Explorer. The target's path is now read with a two-step lookup that no longer blocks, so the shortcut's real folder opens and the target is selected inside it.
- **Fixed** **The three system dialogs that interrupted it are gone** — *The operation has been aborted*, *The renderer process crashed (window main)* and *Windows can't find the `\` file* no longer show up. The shortcut work now runs off the main thread with a timeout, the shell resolve call that could block forever was dropped, and a shortcut whose target no longer exists quietly falls back to opening the folder the `.lnk` itself sits in instead of being handed to the shell.
- **Changed** **The visual effects defaults now match the specification** — In *Settings > UI appearance > Visual effects* the overlay blur is 0px (was 64px on inner pages and 32px on the home page), the overlay opacity is 0% (was 5%) and the overlay noise is 0% (was 5%). Everything else - overlay media contrast 100%, overlay media brightness 100%, overlay noise scale 0.5, overlay blend mode *Normal*, blend with *Interface*, the three switches, and the style settings' brightness 100% / contrast 100% / dialog backdrop blur 8px - already matched and is unchanged. *Reset visual effects to defaults* on that page returns to these values, and so does a fresh install on first launch. **Existing installations are not migrated automatically** - press *Reset visual effects to defaults* on that page, or set the three values by hand, to pick them up.
## [3.12.1] - November 2026

**Summary:** Two loose ends from 3.12.0 are closed: a shortcut now wears its target's icon whichever icon scheme the file list uses, and the address bar you type into finally writes paths the Windows way. The Focus Sync background component bundled into this build follows the save dialog again.

### What changed

- **Fixed** **A shortcut keeps its target's icon whatever the icon settings are** — 3.12.0 made a `.lnk` show the icon of what it points at, but only while *System icons* were switched on; with the file list drawn from the icon theme instead, every shortcut fell back to the same generic arrow again. Shortcuts now go through the shell whichever scheme the list uses, so what you see is the target's own icon. A shortcut whose target cannot be found still falls back to the generic shortcut icon.
- **Fixed** **The address bar you type into writes paths the Windows way** — The 3.12.0 change covered the file list, the breadcrumb, *Copy path*, the properties panel and the rest, but the address bar editor and the suggestions beneath it still showed `/`. Both now show the native separator - `\` on Windows - while the application keeps a single internal spelling, so what you type, what gets matched and what ends up on the clipboard stay consistent, and the caret stays where you left it while you edit.
- **Fixed** **Focus Sync follows the save dialog again** — The published 3.12.0 installer still carried the older background component, which lost track of the folder when a *Save as* dialog opened and when a folder was shown under a localized name such as *Downloads*, so nothing was written back. This build carries 0.5.18: it resolves localized folder names, no longer trusts a directory change that reports success without having changed anything, and checks the path before writing it.
## [3.12.0] - November 2026

**Summary:** Paths are written the way Windows writes them, the right-click menu can paste a shortcut, and a shortcut shows the icon of the program it points at.

### What changed

- **New** **Paste a shortcut from the right-click menu** — Copy a file or a folder, then right-click a folder and pick *Paste shortcut*: whatever is on the clipboard lands there as a `.lnk` shortcut pointing at it instead of a copy of the file itself. The clipboard is left as it is, so the same content can be pasted into as many folders as you like. The entry appears only when the clipboard actually holds files - a picture on the clipboard cannot become a shortcut - and only where there is a folder to paste into.
- **New** **A shortcut shows the icon of what it points at** — A `.lnk` in the file list used to carry one generic arrow for every shortcut, whatever it pointed at. It now shows the icon of its target, so a shortcut to an executable wears that program's own icon. A shortcut whose target cannot be found - a broken link, or one pointing at a place that no longer exists - falls back to the generic shortcut icon instead of showing nothing at all.
- **Changed** **Paths are written the way Windows writes them** — Every path the application shows you, and every path it hands to the clipboard, now uses the native separator: `\` on Windows, `/` on macOS and Linux. This covers the address bar, the breadcrumb, *Copy path* on a file or a folder, the properties panel, the global search results, tab titles and the drive cards on the dashboard. Remote and virtual locations keep their own spelling, because there the separator is part of the address rather than a separator between folders.
## [3.11.0] - November 2026

**Summary:** As imagens já podem ser rodadas e invertidas pelo menu de contexto, com a alteração guardada de imediato; um ícone fixado na barra de tarefas sobrevive a uma atualização; e o menu de contexto dos resultados da pesquisa global voltou, incluindo «Abrir a pasta que contém».

### What changed

**Novo:** Rodar e inverter uma imagem pelo respetivo menu de contexto. Ao selecionar um único ficheiro de imagem, o menu de contexto passa a oferecer *Rodar para a esquerda*, *Rodar para a direita*, *Inverter horizontalmente* e *Inverter verticalmente*. Escolher uma destas opções edita a imagem e volta a escrevê-la imediatamente no mesmo ficheiro: sem diálogo, sem *Guardar como* e sem uma segunda confirmação. A rotação e a inversão são operações inversas uma da outra, por isso o aspeto original pode sempre ser reposto aplicando a operação oposta. As quatro entradas aparecem apenas com uma única imagem — nem em pastas, nem com vários ficheiros ao mesmo tempo, nem em SVG.

**Corrigido:** Um ícone fixado na barra de tarefas já não desaparece depois de uma atualização. Ao instalar uma nova versão, o desinstalador antigo era executado como se se quisesse remover o programa e levava consigo a fixação na barra de tarefas. Agora, ao instalar por cima de uma versão existente, o desinstalador antigo entrega o programa em vez de fazer a limpeza: a fixação, o atalho do menu Iniciar e a entrada de arranque automático mantêm-se onde estavam. Uma desinstalação feita de propósito continua a removê-los.

**Corrigido:** Os resultados da pesquisa global voltaram a ter menu de contexto. A lista de resultados tinha sido reescrita como uma lista leve, e o menu desapareceu com ela: clicar com o botão direito num resultado não fazia nada, e «Abrir a pasta que contém» — a entrada que salta para a pasta do ficheiro e o seleciona — também tinha desaparecido. O menu voltou, traz o item sobre o qual se clicou com o botão direito e sabe que está a ver resultados de pesquisa: «Abrir na pasta que contém» abre a pasta no painel de navegação ao lado e seleciona aí o ficheiro, enquanto «Abrir a pasta que contém» entrega a localização ao Explorador do Windows. As entradas que não podem funcionar dentro do painel são omitidas em vez de aparecerem sem efeito.

**Melhorado:** editar uma imagem grande não congela mais a janela. O trabalho acontece em segundo plano, um aviso mostra o progresso até a imagem ser gravada de novo, e um ficheiro danificado reporta o problema em vez de derrubar a aplicação.

## [3.8.0] - October 2026

**Summary:** O visual de *papel de arquivo* passou por uma segunda rodada de trabalho. Os dois temas *Warm Paper* ficaram mais claros e menos saturados na área principal, todos os ícones passaram a ser desenhados em traço bege claro, os ícones de pasta ganharam um destaque verde abafado, as abas inativas ficaram esmaecidas e ganharam uma borda bege acinzentada, o cabeçalho da lista passou a assentar sobre um fundo mais escuro com uma linha acima e abaixo, e pastas e arquivos não dividem mais o mesmo fundo. No *Vivid* os botões da barra de ferramentas recebem cores conforme a função que exercem, as abas se ajustam ao próprio título, e o ícone do aplicativo foi redesenhado na paleta de papel quente. A extensão *Seguir caminhos* voltou a funcionar depois de uma atualização.

### What changed

**Melhorado: os temas *Warm Paper* foram ajustados uma segunda vez.** A área principal está mais clara e menos saturada do que antes. Todos os ícones são desenhados no mesmo traço bege claro, os ícones de pasta ganham um destaque verde abafado, as abas em que você não está ficam esmaecidas e levam uma borda bege acinzentada, o cabeçalho da lista assenta sobre um fundo mais escuro com uma linha acima e abaixo, e a régua de ícones à esquerda é uma tinta escura com ícones claros sobre ela.

**Melhorado: os botões da barra de ferramentas recebem cores conforme sua função.** No *Vivid* cada botão no canto superior direito ganha uma cor própria - visão dividida, árvore de pastas, detalhes, comparar, mais, extensões, pesquisar, novo, filtro - e os botões à esquerda da barra de endereço (voltar, avançar, subir, início) também recebem um cada. Toda cor foi calculada sobre a barra de título do seu tema, de modo que nenhum ícone fica abaixo do 3 : 1 que os gráficos sem texto precisam manter.

**Melhorado: uma aba ocupa só a largura de que o título precisa.** Antes todas as abas tinham a mesma largura, então um nome curto deixava um vão e um nome longo era espremido. Agora a aba cresce com o título até um máximo, e um título ainda longo demais é cortado com reticências.

**Melhorado: uma linha de pasta e uma de arquivo não assentam mais sobre o mesmo fundo.** Na visão de lista a linha de pasta ganha um tom próprio, um pouco mais quente, enquanto os arquivos permanecem na superfície lisa, de modo que uma lista longa se lê pela forma em vez de ler cada linha.

**Alterado: o ícone do aplicativo foi redesenhado na paleta de papel quente.** Para a régua escura dentro do aplicativo, é uma pasta clara com um alfa de tinta escura sobre ela; para o instalador e a barra de tarefas, é uma pasta de tinta escura com um alfa claro.

**Corrigido: a extensão *Seguir caminhos* volta a funcionar depois de uma instalação ou atualização.** A etapa de desinstalação do instalador desativava a tarefa agendada da extensão, e a etapa de instalação apenas a iniciava - o que não pode funcionar com uma tarefa desativada. O instalador agora ativa a tarefa antes de iniciá-la, de modo que a extensão volta sozinha depois de uma atualização. Se ela ainda não responder, reinicie o aplicativo uma vez.

**Corrigido: o script de instalação da extensão não escreve mais um título corrompido.** O travessão do título era gravado como caractere literal e lido com a página de código do sistema, então em um Windows de outra língua o título na lista de extensões saía como um emaranhado. O script agora é ASCII puro, monta o travessão em tempo de execução e repara um título que já havia sido gravado corrompido.

## [3.7.0] - October 2026

**Summary:** Os temas da marca ganharam profundidade. *Warm Paper* já não se lê como uma única folha creme lisa: a barra de ícones à esquerda, os separadores dos diretórios abertos, o separador ativo, a árvore de pastas, o painel de detalhes à direita e a coluna de navegação da página de definições têm agora cada um a sua tonalidade, e a árvore de pastas alterna linha a linha. *Energia vibrante* pinta agora os ícones da barra de ferramentas com cores diferentes em vez de um só cinzento, e a vista de lista mostra a mesma margem esquerda colorida em cada entrada que a vista de miniaturas já tinha. *Seguir o sistema* foi mantido como um tema frio fixo chamado *Pinheiro frio*, a opacidade da sobreposição predefinida é agora 5% e todo o conjunto foi reformulado para que o claro e o escuro se sustentem bem.

### What changed

**Melhorado: os temas têm profundidade em vez de uma cor chapada.** A janela era um único campo creme e só o texto distinguia as coisas. Agora cada região tem a sua tonalidade, para que o olho as distinga sem ler: a barra de ícones à esquerda é a superfície mais escura, os separadores dos diretórios que abriu percorrem um segundo e um terceiro tom, o separador em que está efetivamente fica acima deles, a árvore de pastas alterna entre dois tons linha a linha, o painel de detalhes à direita fica um degrau atrás e a coluna de navegação da página de definições tem uma tonalidade própria. As barras de deslocamento da árvore de pastas são pintadas na família de cores do papel quente, e não no cinzento do sistema.

**Melhorado: os ícones da barra de ferramentas em *Energia vibrante* têm cores diferentes.** Os ícones da barra de ferramentas do explorador de ficheiros eram todos desenhados no mesmo tom de cinzento, o que os fazia ler-se como uma única linha desfocada. Em *Energia vibrante* passam agora a ter cores diferentes conforme aquilo que fazem, para que encontre o botão que procura de relance. Os dois temas *Warm Paper* mantêm o seu cinzento discreto, porque é esse o seu propósito.

**Melhorado: a vista de lista mostra uma margem esquerda colorida.** Na vista de miniaturas, cada entrada já tinha uma faixa colorida ao longo da margem esquerda. A vista de lista só a tinha como marca para as entradas assinaladas para cópia ou deslocação. Agora o tipo da entrada - uma pasta, uma imagem, um vídeo, um ficheiro de áudio, um documento, um arquivo comprimido - é indicado pela cor dessa margem, nos dois modos de visualização, para que ambos se leiam do mesmo modo.

**Alterado: *Seguir o sistema* é agora um tema frio fixo chamado *Pinheiro frio*.** Seguir o sistema operativo fazia a aplicação parecer diferente em cada máquina, e não é para isso que serve um tema da marca. O seletor de temas já não o oferece; no lugar dele está *Pinheiro frio*, um tema calmo azul-esverdeado que é o mesmo em todo o lado e que se aguenta no seletor ao lado dos temas quentes. Uma instalação nova abre em *Papel quente · Claro*. Se o seu tema guardado era *Seguir o sistema*, passa a *Pinheiro frio* no arranque seguinte, e as restantes definições ficam como estavam.

**Alterado: a opacidade da sobreposição predefinida é 5%.** Os efeitos visuais nas definições podiam ser fortes ao seu gosto, mas o valor predefinido era forte demais para ler texto por cima com conforto. Agora começam nos 5%, o que mantém o efeito visível sem atrapalhar.
## [3.6.7] - October 2026

**Summary:** O seletor de temas ficou mais curto e a aparência padrão mudou. Os seis temas de estilo macOS Finder e a opção integrada *Claro*, ainda inacabada, foram removidos, e a aplicação abre agora em *Papel quente (claro)*, um dos novos temas da marca. *Escuro* e *Seguir o sistema* continuam iguais.

### What changed

**Alterado: menos temas e um novo padrão.** O seletor listava até agora doze aparências integradas. As seis de estilo macOS Finder (macOS Native, Refined Modern e Translucent Glass, cada uma em versão clara e escura) foram removidas, assim como a opção integrada *Claro*, ainda marcada como em desenvolvimento. Restam *Escuro*, *Seguir o sistema* e os três temas da marca: *Papel quente (claro)*, *Papel quente (escuro)* e *Vivid*. *Papel quente (claro)* é agora o padrão: uma instalação nova abre nele e o Ctrl+T alterna entre ele e *Escuro*. Se o tema guardado era um dos removidos, a aplicação passa-te para *Papel quente (claro)* no arranque seguinte e não mexe em mais nenhuma definição.

## [3.6.6] - October 2026

**Summary:** Uma atualização não falha mais enquanto o aplicativo ainda está em execução. Ao instalar uma versão nova por cima de uma antiga, a instalação podia parar com «Uninstall was not successfully» mesmo depois de você clicar em OK no aviso que pedia para fechar o aplicativo em execução: o desinstalador antigo pedia que o aplicativo se fechasse, mas nunca esperava que isso realmente acontecesse, e depois perguntava ao sistema operacional se o programa instalado continuava em uso — a resposta continuava sendo que sim, e ele desistia. Agora o instalador fecha o aplicativo por conta própria e espera até que o arquivo do programa esteja realmente liberado antes de chamar o desinstalador antigo, de modo que a pergunta nem chega a ser feita.

### What changed

**Corrigido: O caminho da atualização executa o desinstalador publicado com a versão anterior, e esse desinstalador não pode mais ser alterado: ele já está nas máquinas que estão sendo atualizadas. Ele pedia que o aplicativo em execução se fechasse, retornava de imediato e, cerca de dois segundos depois, perguntava ao sistema operacional se o programa instalado ainda estava em uso. A resposta continuava sendo que sim, então ele mostrava «O aplicativo está em execução, clique em OK para encerrá-lo»; mesmo depois do clique em OK o encerramento podia falhar, o desinstalador abortava com um erro e o instalador reportava uma desinstalação falha. Agora o instalador fecha o aplicativo por conta própria e espera até que o arquivo do programa possa ser aberto em exclusividade — prova de que nenhum processo o mantém aberto — antes de chamar o desinstalador antigo. A espera acontece nos dois sentidos: uma vez antes de instalar e uma vez antes de desinstalar. O resultado é que a pergunta nunca é feita e a atualização segue sozinha.**

**Novo: três temas de marca.** O seletor de temas passa a oferecer três aparências. *Papel quente (claro)* cobre toda a janela com um fundo creme, os cartões quase não têm cantos, os separadores são finíssimos e os títulos pequenos são em serifa. *Papel quente (escuro)* é a mesma ideia no escuro: um quase preto morno em vez do cinza frio de sempre. *Vivid* é a versão chamativa: cartões com cantos mais arredondados, uma barra de ícones em azul-aço-escuro à esquerda, uma faixa colorida na borda esquerda de cada cartão e violeta elétrico como cor de destaque. Nenhum dos três altera a disposição: a barra de ícones mantém exatamente a largura que tinha, os painéis mantêm a deles e nenhum controle muda de lugar. O azul-aço da marca, que não aparecia em nenhum dos seis temas embutidos, agora está na barra de status e no painel de detalhes.

## [3.6.5] - October 2026

**Summary:** Duas coisas visíveis. Todos os fundos padrão agora vêm dentro do instalador e mudam de imediato: a imagem de capa da página inicial é redesenhada assim que você escolhe uma, em vez de esperar por um download que talvez nunca termine. E o seletor de temas agora oferece seis aparências no estilo do Finder do macOS, em claro e escuro, ao lado das que já existiam.

### What changed

**Corrigido: a imagem de capa da página inicial muda assim que você escolhe um fundo.** Clicar na capa abria o gerenciador de fundos, mas escolher uma imagem ali não produzia efeito visível algum: a foto continuava a mesma. O motivo: todos os fundos padrão ainda eram buscados na rede no instante do clique, então a mudança demorava muito ou nem acontecia. Agora todos estão dentro do instalador (21 imagens, cerca de 24 MB), a lista abre sem uma única requisição de rede e a capa é redesenhada em uma fração de segundo: cerca de 240 ms na máquina de teste.

**Adicionado: seis temas no estilo do Finder do macOS.** O seletor de temas traz agora três aparências novas, cada uma em versão clara e escura, que podem ser alternadas com as existentes a qualquer momento. *macOS Native* é a mais sóbria: janela branca, barra lateral cinza-clara, o azul do sistema, divisórias finíssimas. *Refined Modern* mantém o acento quase preto que o aplicativo sempre teve e muda as camadas: cantos mais arredondados, sombras mais suaves, mais espaço. *Translucent Glass* deixa a imagem atrás da janela aparecer através dos menus e das janelas suspensas. As três que já existiam - Claro, Escuro e Seguir o sistema - permanecem exatamente como estavam.

## [3.6.4] - October 2026

**Summary:** Três coisas, uma delas invisível. A aplicação passa a ocupar muito menos memória do que antes - na mesma máquina, na mesma conta e no mesmo disco, o working set na arranque a frio desce de 961,2 MB para 742,8 MB (-22,7%) e a cache em disco de 805,58 MB para 66,21 MB (-91,8%). Uma falha do processo de renderização do WebView2 já não deixa uma janela em branco: um watchdog recarrega a página sozinho e só pede para reiniciar se ela não voltar. E a pesquisa global deixa de devolver nada em consultas curtas: "pdf", "doc" ou "095" muitas vezes não encontrava nada.

### What changed

**Melhorado: a aplicação ocupa muito menos memória.** A cache de miniaturas da interface já não é reconstruída de raiz a cada mudança de vista (o processo de renderização devolve 68 MB - quase toda a poupança vem daqui), a janela oculta de pré-visualização já não é iniciada antecipadamente (um processo de renderização do WebView2 a menos) e um conjunto de alterações estruturais (índice de pesquisa, observação de pastas, lista virtualizada) trata do resto. A cache acumulada de miniaturas e do índice de pesquisa também foi limpa: 739 MB a menos no disco, reconstruídos quando forem precisos.

**Adicionado: uma falha do WebView2 recupera-se sozinha.** Quando o processo de renderização morria, a janela ficava branca e a única saída era reiniciar o programa. Agora um watchdog vigia-o: se o processo de renderização desaparecer, ou se a interface deixar de enviar o sinal de vida durante mais de 20 segundos, a página é recarregada. Se voltar, nada acontece. Se não voltar, uma caixa de diálogo do sistema pergunta se quer reiniciar o programa - uma vez por falha.

**Corrigido: consultas curtas na pesquisa global não devolviam nada.** Pesquisar "pdf", "doc" ou "095" devolvia normalmente uma lista vazia. O cálculo da pontuação saía cedo em «o nome contém a consulta», pelo que a comparação por tokens nunca chegava a correr: uma correspondência tão óbvia como "doc" em "report.docx" ficava com 0,845, enquanto o limiar para consultas de três caracteres é 0,9 - era descartada, e a pesquisa por extensão ficava quase sempre vazia. Agora os dois caminhos guardam o maior dos dois valores, pelo que uma correspondência que não está no início do nome ultrapassa o limiar. O limiar em si não muda; a pesquisa aproximada em consultas curtas continua igualmente rigorosa.

## [3.6.3] - October 2026

**Summary:** Three things that were quietly getting in the way. Deleting a file for good now does what you expect when you press Enter — the confirmation used to open with the keyboard focus on *Cancel*, so Enter closed it again and left the file where it was - the only way to confirm was to reach for the mouse. And the list view now separates folders, pictures, videos and other files into groups, the way the thumbnail view already did, so the thing you are looking for is one heading away instead of somewhere in the middle of a long list. Renaming no longer opens a dialog either: the name turns into a field right where it stands, and the arrow keys keep taking you from one file to the next with the field still ready, so a whole pile of files can be renamed in a row.

### What changed

**Fixed: Enter now confirms the permanent delete.** Choosing *Delete from drive* (or pressing Shift+Delete) opens a confirmation with two buttons, *Cancel* and *Delete*. Pressing Enter right after it opened did nothing at all: the keyboard focus landed on the *Cancel* button, so Enter activated Cancel and the dialog closed again without deleting anything. It now confirms the deletion. The rule is deliberately narrow: if the focus is already on a button, Enter keeps its normal meaning, so tabbing to *Cancel* and pressing Enter still cancels, and a second press never deletes anything twice.

**Added: the list view groups entries by type.** The list view showed every entry in one long, unbroken list, which is exactly where the thumbnail view draws a line between folders, pictures, videos and everything else. The list view now draws the same line, and each group gets a heading of its own. The sorting you chose still applies inside each group, the tree layout is untouched, and what the keyboard selects — including a Shift range — follows the order you actually see, so a range stays a range instead of jumping across the headings.

**Added: renaming happens in place.** Pressing F2 — or picking *Rename* in the right-click menu for a single entry — used to open a dialog with the name in it. The name is now edited right where it stands, in the list or in the thumbnail view. Enter keeps the new name, Escape puts the old one back. And the part that matters when a lot of files need renaming: once a name has been changed, the arrow keys still move to the next and the previous entry with the field ready, so a whole run of files can be renamed in a row without going back to the mouse. Bulk renaming, and renaming in the tree layout, keep using the dialog.

## [3.6.2] - October 2026

**Summary:** Copying files to and from a remote server (SFTP, FTP or FTPS) now tells you what is actually happening. Uploading used to fail with nothing but a number in the way — no reason, and no way to tell whether the server had refused the file or the application had quietly skipped it. Pasting files into the remote pane reported *Destination path does not exist*, which was never a statement about the server at all: the remote path was being handed to the local copy engine, which asked the local file system and of course found nothing there. The remote transfer channel now has its own path, shows a progress bar while it works, and asks before it replaces anything.

### What changed

**Fixed: a failed upload now says why it failed.** When the remote already held a file with the same name, the old policy was to skip it silently — the file was left alone and the reason never reached the interface. The result dialog used to show counts and nothing else. It now reports what happened to every file: which ones were transferred, which ones were skipped, which ones failed, and why. A file you chose to skip is no longer listed twice.

**Fixed: pasting into the remote pane no longer reports a path that does not exist.** Pasting into a remote panel sent a `sfm://remote/...` path to the local copy engine, which asked the local file system whether that path exists and was told no, every time. Pasting into a remote panel now goes through the remote transfer channel, and the same rules apply there as for a transfer started from the toolbar.

**Added: a remote transfer now asks before it overwrites anything.** If the remote already has a file with the same name, a dialog lists them and lets you decide one by one — overwrite, or skip. Tick *use the same choice for all files with the same name* and one decision settles the whole batch, which is what you want when you are moving a folder of files across. The files you chose to overwrite are the only ones the application is allowed to replace; nothing else on the server is touched.

**Added: remote transfers show a progress bar.** Uploading or downloading a large tree used to be a wait with nothing to look at. The progress dialog says what is being transferred, how many items are done out of how many, and the totals are worked out before the transfer starts — so the bar moves forward instead of jumping to the end and back to the start again. Downloading a remote file is available from the right-click menu of the remote entry.

## [3.6.1] - October 2026

**Summary:** Dragging a file out to another program now works whether this window is maximized or not. Until now the system-level drag only began once the pointer left this window, and a maximized window covers the whole screen, so the pointer was still "inside" the window while it sat over a chat program in front of it — the file was never handed to the system at all. The application now asks Windows what is actually under the pointer and switches to the system-level drag as soon as the pointer rests on another program. The same pass makes the window you are dragging towards come to the front while the drag runs, and hands the foreground back to it afterwards.

### What changed

**Fixed: a file could not be dragged into another program while this window was maximized.** The system-level drag used to start only when the pointer left the application window. With the window maximized that never happens: the window covers the screen, so a pointer sitting on a chat program in front of it is still within this window's coordinates, and nothing was ever dragged out — the drag simply ended when the button came up. The application now asks Windows what is under the pointer, and as soon as the pointer rests on a different program the file is handed over to the system's own drag-and-drop, which is what lets it land in a chat window. The answer has to hold for a moment before the drag begins, so that merely passing over a window on the way somewhere else does not start a drag by accident. Dragging inside this window is unaffected: a file dropped on a folder here is still moved the way it always was.

**Fixed: the program you are dragging towards now comes to the front, and keeps the focus afterwards.** Windows does not raise the window under the pointer during a system-level drag, and when the drag ends it activates the window the drag came from — which put this application on top of the program you had just dropped the file into. On the new route the application raises the target while the drag is in progress and hands the foreground back to it when the drag ends, so the drop can be seen and the program you dropped into stays in front.

## [3.6.0] - October 2026

**Summary:** A file that Windows refuses to delete can now be dealt with from the right-click menu. Two entries were added. The first one asks Windows which program is holding the file open and shows you its name and process id, so you can tell an editor from a backup tool from a stuck service — and end one of them if that is what you want. The second one deletes the file anyway: it clears the read-only flag, then marks the file so that it disappears the moment the program holding it lets go, and if even that is refused, asks Windows to delete it at the next restart. If none of the three works, it says so plainly instead of pretending the file is gone. Neither entry needs anything extra installed — the Windows APIs that do the work were already part of the application's own dependencies.

### What changed

**Added: the right-click menu can now tell you what is holding a file open.** Delete a file and Windows says the operation cannot be completed because the file is open in another program, and leaves you there. The new *Unlock file* entry asks Windows which programs have the file open and lists them with their process ids. You can end one of them from the same dialog, and the application checks again afterwards whether the file can be deleted now. It never deletes anything itself: it clears what is in the way — the read-only flag and the programs holding the file — and then tells you the file is free.

**Added: the right-click menu can now delete a file that will not delete.** Some files refuse to be deleted no matter what you try: they are read-only, or a program holds them open without allowing the deletion. The new *Delete anyway* entry tries three things in order, cheapest first. It clears the read-only flag. If the file is still held, it marks the file for deletion, which makes it disappear as soon as the program holding it closes — no restart needed. If that is refused as well, it registers the file with Windows to be deleted at the next restart, which needs administrator rights. Every step reports what actually happened: a file that could not be deleted is reported as such, not as a success.

**Improved: the two new entries only appear where they can work.** They are shown on Windows, for a single item at a time, and never for a remote location — a file lock on a remote server is not something this machine can clear — nor for a virtual location or the root of a drive.

## [3.2.11] - October 2026

**Summary:** Alpha File Manager can browse remote servers for real. SFTP, FTP and FTPS connections open a remote folder tree you can walk, the two panes can be told to browse together, files and folders can be uploaded and downloaded, and remote files can be deleted. On top of that, seven rounds of local work landed: a new tab opens on your drives, the drives page shows how full each drive is, columns that have nothing to say were dropped, the remote tree follows the pane you are working in, the delete options became a real menu, and the pane that receives a transfer now shows the result straight away.

### What changed

**Changed: a new tab opens on your drives.** Clicking + used to open your home folder, which is rarely where you want to be. It now opens the locations page -- your drive list -- which is also where you start from when you only want to go somewhere else. The setting still chooses between your drives, your home folder and a folder you pick; only the default moved. Anything you have already chosen yourself is left alone.

**Added: the drives page shows how full each drive is.** In the grid view every drive card is filled from the left in proportion to how much of it is used. The fill comes in three strengths rather than one continuous colour: a faint wash while there is room to spare, a stronger one past 60% used, and a light red, no louder than it needs to be, once less than 20% of the drive is left -- the point at which you start running out. Exactly 20% left is not counted as low. A drive whose size cannot be read is left plain instead of being drawn as an empty one, because "cannot tell" and "empty" are not the same thing.

**Added: a free space column in the list view.** The list view has a Free space column sitting to the right of Size, showing how much room is left on each drive. It is on by default, can be hidden and dragged into place like the other columns, and reads `--` for anything that is not a drive -- "this does not apply" and "there is no room left" are different things, and only one of them should look urgent.

**Changed: the locations page no longer shows a modified time column.** The locations page lists **drives**, and a drive has neither a modified time nor a creation time -- both columns are nothing but dashes, taking up room without saying anything. They are now left out of that page, and "Created" stays out of it even if you turn it on yourself. This is **only for that page**: the global column preferences are untouched, so a normal folder still shows the date columns.

**Changed: the free space column only appears on the locations page.** The free space column added in the previous round shows a dash for every row in **any other folder** -- there are no drive entries there -- so it takes up room without saying anything. It now appears only on the locations page, which really does list drives. Ordinary folders keep their date columns, and the two rules are complementary.

**Fixed: the size column rendered its title twice.** The header read "Size ⓘSize" -- the title was rendered twice, with the icon that explains how size is worked out in between. The cause was a mis-paired `v-if` / `v-else` in the template: the `v-else` on the last button paired with the `<span v-if>` above it rather than with the branch holding the icon, so the size column rendered both the button with the icon and the one without it. The three branches are now mutually exclusive: the title appears once, and the icon and the sort arrows are unchanged.

**Added: remote files can be deleted.** A remote file had no delete entry at all -- the row of quick-action icons was empty for it and there was no "Delete" in the right-click menu, so it could only be looked at. There is now a trash button in that row and a "Delete" entry in the right-click menu. There is no recycle bin on a remote server, so a remote entry gets one "Delete" rather than a "Move to recycle bin" that could not work. It asks once first, and says plainly that there is no recycle bin and the file cannot be recovered. A directory has to be empty first -- neither protocol deletes recursively, and the server refuses a directory that still has things in it; the message then says to empty the directory first. If your account is not allowed to delete, the menu entry is **still there** -- it is never hidden -- and the server's refusal is reported as it is. Whether the delete can happen depends on whether your account is the owner, in the group, or "other" on the server; the front end cannot work that out, and guessing wrong would grey out an entry that would have worked.

**Fixed: the pane you transfer to did not show what you just transferred.** After downloading a remote file to the local pane, or uploading a file or a folder to the remote pane, the pane that **received** the files kept showing what it had before -- the new file only turned up after you refreshed by hand. The receiving pane now reads its directory again as soon as the transfer finishes, so the file is there straight away. It is the pane that refreshes **itself**, and only when the directory it is showing is the one that received the files: if you moved that pane somewhere else in the meantime, it is left alone rather than being re-read into the wrong place. A transfer that was skipped because the target already had a file of that name changed nothing, so nothing is re-read for it.

**Fixed: the tree showed an expanded root with nothing under it.** Switching between a local and a remote pane rebuilds the tree's rows from scratch, and a rebuilt row starts out empty. The record of which directories had already been read, however, was never cleared to match -- so the second time you arrived at the remote tree, the tree believed it had already read that folder and never read it again. The row was expanded, the children were never filled in, and it looked like the remote directory could not be read at all. The record is now cleared whenever a row is rebuilt empty.

**Fixed: the tree did not scroll to the directory you were in.** Choosing a directory is supposed to bring it into view: the row is highlighted, and the tree scrolls to it. The scrolling half never ran. The element that was supposed to be scrolled was the one carrying the right-click menu trigger, and the menu library rebuilds that element in a way that discards the reference to it -- so the code that was meant to move it had nothing to move, and returned quietly instead of failing. The scrolling container is now a separate element the menu library leaves alone, the current directory is read before its position is worked out, and the tree scrolls by the smallest amount that brings the row into view. A row that is already in view is left alone, so a tree you have expanded by hand is not scrolled out from under you.

**Fixed: the tree could sprout extra roots of its own.** When the directory you were in sat more than one level below the tree's root, the folders in between were never read, so the directory you were in could not be found among the tree's rows and was added as a root of its own. The chain of folders between the root and your directory is now read in order, so the tree keeps a single root and your directory stays where it belongs.

**Fixed: the tree kept the local drive list after you moved to a remote pane.** The tree's roots and its highlighted row were being read from two different places. The roots came from the path saved for the tab, which is the local folder you started from; the highlighted row came from the path the pane is actually showing. Once you navigated the remote pane, the two disagreed: the tree still showed `Win (C:)`, `Program (D:)` and the rest, all folded, while the pane was somewhere else entirely. Both now come from the same place, so a remote pane gets a remote tree.

**Fixed: the non-focused pane could steal the tree's selection.** With the window split in two, both panes reported their current directory, and the tree took whichever report arrived last. The remote pane is slower to connect and to read, so its report arrived after the local pane's and replaced the selection with a remote path, while the roots stayed local. Nothing in the remote tree was reachable, so it expanded nothing. Only the pane you are actually working in can change the tree's selection now.

**Fixed: the tree scrolled before the row it was aiming at existed.** The scroll ran as soon as the selected path changed, but at that moment the tree was still the old one -- the remote row had not been drawn yet, so there was nothing to scroll to and the code returned without doing anything, silently. When you came back later and the row was there, nothing scrolled to it. The tree now watches where the selected row sits among the visible rows, and scrolls when that row appears or moves. Scrolling the tree by hand does not move the row, so your own scrolling is not undone.

**Fixed: two features disappeared depending on where you had been.** The list of saved remote connections was only read when the sidebar's remote panel or the settings page happened to open first. Open the navigator straight away and that list was still empty, which took two things with it: the **Permissions** entry in the right-click menu decides whether to show itself by asking which protocol the connection uses, and the tree root labels a remote connection by its name -- with no connection to look up, the menu entry vanished and the root fell back to showing the 32-character connection id instead of the connection's name. Neither reported an error; they just quietly stopped working until you visited a screen that happened to load the list. Connections are now read as part of startup, before the window is shown.

**Fixed: the two delete options could not be clicked.** After you select a file or a folder, the trash icon in the top right used to float out two lines of text -- "Move to recycle bin" and "Delete from drive" -- but they were only a *tooltip*, not a menu: they vanished as soon as the pointer moved away, and there was nothing to click. They are now a real dropdown, with one entry per operation and the keyboard shortcut shown next to each. The Del and Shift+Del shortcuts are unchanged.

**Changed: permissions are picked from a list.** Setting permissions asked you to type the octal digits yourself, where one wrong digit either widens or narrows someone else's access to the file. The field is now a list of the usual modes, each shown with its `rwxr-xr-x` form so you can tell 640 from 644 without leaving the list. Whichever mode the file already has is always in the list, even when it is not one of the usual ones -- opening the dialog and pressing Apply without changing anything leaves the mode exactly as it was. The owner / group / others breakdown below updates as you pick, as before.

**Changed: the remote tree is rooted at the folder you configured.** When you focus a remote pane, the tree now starts at that connection's configured directory rather than at the connection itself, so you see the project you set up rather than having to walk down through the parent folders. The root follows the connection's setting, so it does not move as you navigate -- which is what keeps the tree from rebuilding under you.

**Fixed: the root was labelled with the connection's identifier.** The name shown for a root row was decided once, when the row was built. The tree's root can be worked out immediately, but the label has to wait for the connection list, which loads asynchronously -- and the two do not change the tree's roots, so the row was never rebuilt and the name stayed on the path's last component. For a remote root that last component is the 32-character identifier. Root names are now recalculated once the labels arrive, and are also refreshed if you rename the connection.

**Fixed: three phantom roots appeared above the real one.** Selecting a directory expands the whole chain of ancestors, and that code does not know where the tree's roots are. With the root now being the configured folder, that chain included folders *above* it, and each one that was not already in the tree was added as a root of its own. A path that sits above a root is now left out -- the tree starts at its root, and what is above it is not part of the tree.

**Fixed: going up a level did not move the other pane.** The two panes were lined up by directory name, which works while you are going *down* into a folder that happens to share a name. Going *up* is the case where the names differ: the parent of a local `wp-content` is `E:\website_sbt`, the parent of a remote `wp_root\wp-content` is `…\wp_root`, and no amount of name matching reconciles those. Every time a synchronization has actually succeeded, the pair is now remembered, along with its parent; moving up then follows what was established rather than what is spelled alike. The correspondence is built from what really happened, not from configuration -- a pair is only remembered once the two panes have genuinely agreed on it.

**Fixed: the folder tree did not follow the panes, at all.** The watch that was supposed to mirror the focused pane's path into the folder tree had been referring to a value declared fifty-odd lines further down, with the watch set to run immediately. Vue evaluates such a getter straight away, which meant an error before initialisation was raised and then *swallowed* -- the page kept working, but the watch never recorded a single dependency and so never fired again. The tree has therefore not followed the panes since it was written, for local paths as much as remote ones. It is now declared after what it depends on, and it watches the path rather than the pane's identity, which does not change when the pane navigates on its own.

**Fixed: opening a connection dragged both panes off their configured directories.** Both panes mount and load on their own, in an order that is not fixed. Because synchronized browsing is a saved setting and was on, whichever pane finished first reported "I opened where I was told to" -- and synchronized browsing read that as a deliberate move, sending the other pane to the last segment of its own path. Neither pane ended up where the connection said it should be, and the local one landed on a directory that does not exist. Each pane's first report is now treated as settling rather than as a move, and synchronization only begins once both have settled.

**Fixed: a missing folder on the other side produced an error.** The two panes line up by name, and a matching name is common rather than guaranteed -- a WordPress image ships a stub `wp-content` inside its document root that nothing local corresponds to. The target is now checked before the other pane moves; if it is not there, that pane simply stays put and says nothing.

**Fixed: the remote folder tree never opened.** The ancestor chain walked straight past the connection root and on into paths the tree does not have, so nothing the tree was asked to expand actually existed. The chain now stops at the connection.

**Fixed: synchronized browsing never did anything.** The toggle was wired to a guard meant for the settings menu, one that latches off once you have opened that menu on a folder that has its own settings. Clicking the button did nothing and wrote nothing to disk. It now writes the setting directly.

**Synchronized browsing is now triggered by entering a directory, in either pane.** It used to fire on *selection* in the left pane only. Double-clicking into a folder cleared the selection before it could be read, and the right pane ignored you entirely. Whichever pane you move is the one that drives; the other follows.

**The button moved next to the left/right swap button,** where you asked for it. Both appear only while split view is on.

**The folder tree switches to the remote tree when focus is in a remote directory.** It already knew how to read over SSH -- the only thing missing was a root. The tree is now rooted at the connection, labelled with the connection name rather than its identifier.

**Fixed: opening a connection ignored the path you gave it.** Every connection has an "initial path" field, and it was saved, validated and shown back to you correctly -- but nothing ever read it. Opening a connection built its path from the connection id alone, so the remote pane always landed on the remote root and you had to walk down to your folder by hand every single time. It now opens on the configured path. An initial path of `/` behaves exactly as before.

**A "synchronized browsing" button in the navigator toolbar.** Linked browsing already worked -- select a single folder in the left pane and the right pane follows -- but the only way to reach it was a setting buried at the bottom of the navigator options menu, which is not somewhere you would look after connecting to a remote machine. There is now a button next to the split-view toggle, and it only appears while split view is on, because with a single pane there is nothing to synchronise with.

**Fixed: synchronized browsing dragged the remote pane back to the local machine.** When one pane showed a local folder and the other a remote one, following along handed the remote pane a local path, so the remote pane quietly turned into a local directory. The two panes now line up by folder name when they are on opposite sides, so entering `wp-content` on the local side opens `wp-content` on the remote side. Two local panes, or two remote panes, keep behaving exactly as they did.

**SFTP, FTP and FTPS all read remote directories for real.** Three protocols, one code path per protocol, each building a fresh connection per operation. The remote root of a saved connection is now a real folder listing rather than the local home directory.

**Host keys and certificates are pinned, and the first sighting asks.** The first time you reach a machine you get a prompt showing its fingerprint before anything is trusted -- never silent trust-on-first-use. SSH public keys and X.509 certificates are stored as separate records for the same host and port, so trusting one never implies the other. For FTPS the fingerprint is the certificate's SHA-256 in the same colon-hexadecimal form OpenSSL prints, so you can compare it against what your administrator gave you.

**A certificate that changes is reported as a change, not as a network failure.** A refused certificate reaches you as "you have not trusted this certificate yet" or "this certificate changed", naming the fingerprint you had trusted before, instead of a generic TLS handshake error that sends you off to debug the network.

**Settings gained a "Trusted hosts" section.** Every remembered host is listed with its kind and fingerprint, and each one can be revoked from there. Revoking an FTPS certificate leaves any SSH record for the same machine untouched.

**Fixed: FTPS could crash the app on first use.** Building the TLS client configuration needed a process-level crypto provider. This repository enables two rustls providers at once, which leaves rustls unable to pick one on its own, so the very first FTPS connection panicked before it could report anything. It now installs the provider it uses everywhere it needs one. Connections tested through the "Test connection" button were affected by the same thing.

### Known limits

**Copying into a remote location is not implemented.** The file operation engine still works entirely against the local filesystem, so a remote path handed to it is reported as missing even when it is there and can be browsed. Uploading and downloading are separate entries of their own and they work; what is missing is the everyday vocabulary around them -- copy, cut and paste across the boundary, renaming a remote entry, and creating a new file or folder there. There is no code path for those yet, and the entries that would use one are not offered in a remote location rather than being offered and then failing.

**FTPS file contents are not encrypted yet.** The control channel is protected by certificate pinning, but the data channel uses the server's default, which for explicit FTPS means plaintext file contents in transit. RFC 2228's `PBSZ` / `PROT P` is not sent. This is a recorded trade-off, not an oversight; when it is added it will refuse loudly rather than falling back to plaintext.

**FTPS has never been run against a real server.** It is covered end to end by a stub server that signs a real certificate and upgrades the connection on `AUTH TLS`, which catches the protocol sequencing but not any wording a real server happens to use. SFTP has been run against a real server; FTP and FTPS have not.

### How this release was verified

**The last round was checked on an installed build.** Everything in the 3.2.11 round was measured on a packaged release build rather than a development build: the new tab opening on the drives page, the drive cards showing their fill, the columns that were dropped and the ones kept, the remote file delete and the delete dropdown, and the pane that refreshes itself after a transfer. The last of those was measured against a real SFTP server -- uploading a file, uploading a folder, downloading a file -- and watching the receiving pane pick each one up. The tree work was checked on a packaged build as well: switching to a remote pane replaces the drive list with the remote tree, expands it down to the directory you are in, and scrolls that row into view.

**The earlier rounds were covered by unit tests and fault injection.** The remote browsing work (3.2.5), the connection's initial path and the synchronized-browsing button (3.2.6), the tree following the panes (3.2.7), the races when a connection opens (3.2.8), going up a level (3.2.9) and the remote tree's root (3.2.10) were each written with tests that fail when the behavior breaks, and each one was then checked by deliberately breaking it. They were not each verified one by one on an installed build, and this release does not claim that they were.

**One defect is still open.** Switching to another tab and back could leave the remote tree with nothing but its root. It could not be reproduced on an instrumented build: with a read counter on each row, the whole chain came back intact (`vol1` 16 folders, `@team` 5, `study_platform` 27, `wp_root` 28, `wp-content` 1). Coming back from the remote tab changes which pane is active, and the tree follows the pane you are actually in -- so what was on screen was the local tree, which is the right answer, not a broken remote one. That is one round without a failure, not a fix, and it is not claimed as one.

## [3.2.4] - October 2026

**Summary:** The first stable build of the 3.2 line. The address bar behaves the way Windows Explorer does, split view can swap its two panes, and the thumbnail size control survives a narrow window. This replaces 3.2.1-beta, which was the last published test build.

### The address bar now works the way you expect

Click the address bar and it turns into an edit box with the current path already selected — paste a new path and press Enter to go there. Previously the caret sat at the end, so pasting appended to the old path and produced a mashed-together string. Press End if you would rather extend the existing path, exactly as in Explorer.

Three defects are fixed together, and any one of them on its own is enough to make pasting a path unreliable:

- **A path was only treated as a folder if it ended with a slash.** Paste `D:\photos\2026` without the trailing slash and you got a single search result back instead of the folder. A bare word such as `photos` is still treated as a search term, so name-based lookup keeps working.
- **Enter no longer depends on the list catching up.** Right after you paste, the suggestion list needs a moment to refresh; pressing Enter during that window used to do nothing at all. It now acts on what is in the input box, immediately.
- **Arrow keys still win.** If you arrow down to a particular file and press Enter, that file is what opens — the typed path does not override your choice.

### The suggestion list reads as a small tree

The first row is the directory you are pointing at: flush left, in a heavier weight, and selected when the list opens, so pressing Enter goes straight into it. Subfolders and files sit one indent in, level with each other, connected by a vertical line with a short dash into each icon and closed off at the last row. Subfolders are listed before files, each sorted by name.

### Swap the two panes in split view

With two panes open, a swap button appears to the right of the search box in each pane's toolbar. Click it and the panes trade folders: whatever the left one was showing, the right one shows now, and vice versa. Each pane keeps its own width and its own place in the tab order — only the folder changes. The button is not there with a single pane, because there would be nothing to swap.

If both panes already show the same folder, nothing happens, and that is deliberate: swapping two identical folders is a no-op, and making the panes flicker through a change you cannot see is worse than doing nothing.

### The thumbnail size control survives a narrow window

On a narrow window the toolbar buttons collapse into a single "..." menu holding back, forward, up, locations, refresh, the list/grid toggle and the two create commands. The thumbnail size control had only ever been added to the wide-screen row of icons, so once the window narrowed below 600px there was no way to reach it at all — not hidden, simply absent.

It is now in both places, in the same order: after the list/grid button on the wide toolbar, and after the matching list/grid item in the "..." menu. Both open the same dialog.

### What this release is

3.2.4 is the first stable build of the 3.2 line. The MCP server introduced in 3.2.1-beta comes along unchanged, still read-only. Nothing in this release can move, rename or delete your files.

## [3.1.3] - October 2026

**Summary:** Directory search had two defects that made recursion look unimplemented; both are fixed. Search options now sit where you can watch results change, and split view keeps directories on the left.

### Directory search: recursion genuinely was not working

The most important fix here, caused by two independent problems stacked on top of each other:

- **The traversal cap counted the wrong thing.** The recursive walk had a "stop once we have seen enough" limit, but it counted **entries scanned**, not entries matched, and the limit was 20× the result limit (50 × 20 = 1000 by default). In a photo directory with 43,167 entries the walk therefore stopped at entry 1000 — indistinguishable from "current layer only". It now stops on match count, with the scan-volume safety valve widened separately.
- **Short queries were discarded by the score threshold.** After a filename substring matched, a score gate still applied, and three-character queries demanded 0.9: searching `095` against `20251009_0095_27.jpg` scores only 0.82, so it was **thrown away on the spot**. This was independent of directory size — small directories failed the same way. The score now only ranks results; it no longer gates them.

The previous release note claiming "directory search is now recursive" was therefore not true at the time.

### Search options moved above the results

Show files / show directories / exact match / typo tolerance / result limit used to live in a button plus popover inside the filter box — but the point of adjusting options is to **watch the results change**, and hiding them behind a popover means opening and closing a floating layer on every adjustment. They are now permanently visible above the search results, so ticking one box updates the list below in view.

**Typo tolerance now actually does something** rather than being decoration: the recursive scan also computes a similarity score when the substring misses. With it off, a misspelled query still finds nothing; with it on, it matches — both directions are covered by tests.

Directory search and global search now **use the same set of options**, instead of each behaving its own way.

### Split view after search: directories on the left, search on the right

Opening global search previously pushed the search UI to the left and shoved directories to the right. It is now the other way round: **the left pane keeps the directory view and the right pane switches to search**, matching the "open containing directory" layout.

### Default search depth 7 → 9 levels

Existing installations are migrated to 9 as well — changing only the default has no effect on people who already have 7 written in their local settings. A depth you set yourself is never overwritten.

### Also

- **Right-click "Add to favorites" now asks for a category**: pick an existing one or create one on the spot.

## [3.0.1] - October 2026

**Summary:** Fixes a data-loss bug in batch rename, found while testing 3.0.0.

### Batch Rename

- **Fixed: a rename could silently overwrite a file the rules left unchanged.** When a new name collided with another file in the same batch that no rule modified, that file was never moved aside and the rename landed on top of it. On Windows this happens with no error at all, so the original content was destroyed and could not be undone. Such a collision is now blocked in the preview, with the conflicting row highlighted;
- **Fixed: Title Case no longer rewrites your separators.** `27_gri_r0_c0` came out as `27 Gri R 0 C 0`, because underscores and hyphens were treated as word breaks and replaced with spaces. Original separators are preserved now, and digits are no longer treated as word boundaries;
- **Fixed: case-only changes are no longer reported as "unchanged".** Converting a selection to UPPERCASE or lowercase showed `0` items to change. A case-only rename is a real operation and is now counted and applied;
- **Fixed: rule options from the interface now take effect.** Checkboxes such as *Include extension* did nothing, because the field names sent to the backend did not match the ones it expected;
- **Numbering is easier to reach.** Numbering only supplies `{n}` for template rules and never renames on its own, which surprised people. A one-click *Add a template rule* button now sits next to it, pre-filled with `{n}-{name}`;

## [3.0.0] - October 2026

**Summary:** The first official release under the Alpha File Manager brand. Adds batch rename, makes drives identifiable in the narrow sidebar, and ships a substantially hardened dialog focus sync extension.

This release also renames the product from Sigma File Manager to **Alpha File Manager** throughout the interface, installer, and error messages. The underlying project lineage is unchanged; existing settings and layouts carry over.

### Batch Rename

Rename many files in one directory at once, with a live preview before anything touches disk.

- **Entry point**: select two or more items, right-click, and choose `Batch rename`. Single selection keeps using the existing `Rename` action;
- **Rules**: find and replace (optionally case-sensitive, optionally including the extension), case conversion (UPPERCASE, lowercase, Title Case, camelCase, snake_case, kebab-case), template names, numbering, and extension changes. Rules apply in the order shown and can be reordered;
- **Template variables**: `{name}`, `{ext}`, `{parent}`, `{size}`, `{date}`, `{n}`, with `{date:YYYYMMDD}` formatting and local time;
- **Live preview**: every entry shows its current and proposed name as you type. Entries that do not change are dimmed;
- **Conflict safety**: a new name that collides with a file outside the batch is blocked rather than overwritten; two entries that would end up with the same name are blocked and named; swap cycles such as `a -> b` and `b -> a` are resolved automatically through a two-pass rename with no user-visible temporary files;
- **Undo**: the last 10 batches are recorded and can be reverted, including batches that failed partway through. Reverting re-checks for collisions and refuses rather than overwriting later changes;

Numbering supplies the value for `{n}` and does not rename on its own; pair it with a Template rule.

### Drive Labels In The Sidebar

Disks in the narrow sidebar are now distinguishable at a glance.

- **Short label on the icon**: each drive icon carries a short label derived from its mount point — `C`, `D`, or the share name for network paths;
- **Why it matters**: the sidebar column is only 24px wide and every drive icon looks alike, so it was impossible to tell partitions apart;
- **Themed outline**: the label uses a 2px stroke in the sidebar's own background colour with `paint-order: stroke fill`, so the icon lines are knocked out behind the glyph. It stays legible in both light and dark themes;

Folder tree panels also start slightly wider, so directory names are readable without dragging the divider.

### Dialog Focus Sync

The Focus Sync extension (`kizemo.focus-sync`) reaches version 0.5.8 with a set of correctness fixes. It navigates Windows file dialogs — including Save As in other applications — to the folder currently focused in Alpha File Manager.

- **No more duplicate writes**: a dialog is no longer navigated twice about 900ms apart, which previously made the address bar visibly jump;
- **Window activation races**: Windows routes activation through a short-lived `ForegroundStaging` window. The extension now waits for the dialog to be foreground again (up to 500ms) instead of giving up and falling through to a path that never actually navigated;
- **Honest restore reporting**: restoring the filename field is now verified by reading the value back. A failed restore returns false instead of reporting success;
- **Cleaner diagnostics**: the trace ring is no longer saturated by health-check polling, so a lost push is distinguishable from a callback that never fired. Dead window handles are reaped on sight instead of accumulating;
- **Sidecar safety**: running the test suite no longer force-kills a sidecar you are actively using;

### Branding

- The application is now **Alpha File Manager** in the interface, the installer, window titles, and error messages;
- The install, upgrade, and uninstall paths are stable across 2.2.x and 3.0.0 — upgrading in place preserves your settings, layouts, and shortcuts;

## [2.2.0] - July 2026

**Resumo:** Integração da área de transferência do sistema com outros aplicativos, seleção por caixa, visualização dividida vinculada, gerenciamento de links, arquivos ZIP protegidos por senha, propriedades nativas no Windows, novas APIs para extensões, suporte ao hebraico e melhorias na navegação.

- [Novos recursos](#novos-recursos)
  - [Integração da área de transferência do sistema](#integração-da-área-de-transferência-do-sistema)
  - [Seleção por caixa](#seleção-por-caixa)
  - [Visualização dividida vinculada](#visualização-dividida-vinculada)
  - [Manipulação de links](#manipulação-de-links)
  - [Janela de Propriedades nativa](#janela-de-propriedades-nativa)
  - [Redimensionamento e reordenação de colunas na lista](#redimensionamento-e-reordenação-de-colunas-na-lista)
  - [Endereço Locais na raiz](#endereço-locais-na-raiz)
- [Extensões](#extensões)
  - [APIs e visualizações de extensões](#apis-e-visualizações-de-extensões)
- [Novas configurações](#novas-configurações)
- [Novos atalhos](#novos-atalhos)
- [Novos idiomas](#novos-idiomas)
- [Melhorias de UX](#melhorias-de-ux)
  - [Extração de arquivos](#extração-de-arquivos)
  - [Ordenação em grade](#ordenação-em-grade)
  - [Extensões shell](#extensões-shell)
  - [Memória da sessão](#memória-da-sessão)
  - [Desempenho do navegador](#desempenho-do-navegador)
  - [Página inicial e menus de contexto](#página-inicial-e-menus-de-contexto)
- [Melhorias na interface](#melhorias-na-interface)
- [Correções de bugs](#correções-de-bugs)

### Novos recursos

#### Integração da área de transferência do sistema

Copie e cole arquivos, pastas e imagens entre o Sigma File Manager e outros aplicativos pela área de transferência do sistema.

- **Transferência entre aplicativos**: copie ou recorte itens no SFM e cole-os em aplicativos como o Explorador de Arquivos, ou cole no navegador caminhos e arquivos copiados de outros aplicativos com `Ctrl+V`;
- **Colar imagens**: cole diretamente em uma pasta as imagens copiadas de navegadores e outros aplicativos;
- **Resolução de conflitos**: quando os itens colados já existem, escolha `Renomear` ou `Mesclar` e resolva cada conflito com Substituir, Ignorar, Manter ambos ou Aplicar a todos;
- **Barra da área de transferência**: exibe opcionalmente uma prévia das imagens e dos caminhos de arquivos copiados de outros aplicativos;

A visibilidade da barra pode ser controlada em `Configurações > Aparência da interface > Área de transferência`. Colar com `Ctrl+V` continua funcionando quando a barra está oculta.

![system-clipboard](./public/changelog/assets/2.2.0/system-clipboard.webp)

#### Seleção por caixa

Arraste em um espaço vazio no navegador para selecionar vários itens com um retângulo de seleção.

- **Modificadores**: mantenha `Ctrl` ou `Shift` para adicionar à seleção atual; mantenha `Alt` para inverter;
- **Seleção mais fácil**: aumente opcionalmente o espaçamento das listas e grades para ter mais espaço onde iniciar o arraste;

Ative em `Configurações > Geral > Visualização de arquivos > Ativar seleção por caixa`.

![box-selection](./public/changelog/assets/2.2.0/box-selection.webp)

#### Visualização dividida vinculada

O novo modo de visualização dividida `Vinculada` oferece um fluxo de trabalho em colunas mais simples: ao clicar em uma pasta no primeiro painel, seu conteúdo aparece no segundo.

O modo independente `Dividida` permanece inalterado. Escolha o modo na opção `Modo de visualização dividida` do menu do navegador ou ative e desative a visualização dividida com `Ctrl+S`.

O ícone do painel de informações também foi atualizado para diferenciá-lo melhor do ícone da visualização dividida.

![linked-split-view](./public/changelog/assets/2.2.0/linked-split-view.webp)

#### Manipulação de links

Crie e inspecione links do sistema de arquivos a partir do navegador.

- **Criar link**: crie links simbólicos, atalhos, links físicos e pontos de junção pelo menu de contexto (`Criar link`);
- **Colunas de links**: colunas opcionais na visualização em lista para Tipo, Links, Destino do link e Status do link (`Válido`, `Quebrado`, `Desconhecido`, `Não suportado`);
- **Comportamento ao abrir**: atalhos de diretórios e pastas com links simbólicos levam aos respectivos destinos; os demais destinos abrem com o aplicativo padrão;

![link-handling](./public/changelog/assets/2.2.0/link-handling.webp)

#### Janela de Propriedades nativa

No Windows, abra a caixa de diálogo nativa de propriedades do sistema para os itens selecionados pelo menu de contexto, pelo menu de ações, com `Alt+Enter` ou com `Alt` + clique duplo.

![native-properties](./public/changelog/assets/2.2.0/native-properties.webp)

#### Redimensionamento e reordenação de colunas na lista

As colunas da visualização em lista podem ser redimensionadas e reordenadas conforme o seu fluxo de trabalho.

- **Redimensionar**: arraste as bordas das colunas para alterar as larguras;
- **Ordem e visibilidade**: gerencie a ordem e a visibilidade no menu `Colunas` do cabeçalho da lista;
- **Opções de largura**: `Preencher largura disponível` e `Definir larguras mínimas`;

![list-column-resize](./public/changelog/assets/2.2.0/list-column-resize.webp)

#### Endereço Locais na raiz

O endereço raiz `Locais` mostra as unidades e os locais virtuais para que você alterne entre eles com mais rapidez.

- **Barra de endereços**: suba um nível a partir da raiz de uma unidade ou abra `Locais` pela barra ou pelo editor de endereços;
- **Favoritos e etiquetas**: `Locais` pode ser adicionado aos favoritos e receber etiquetas como qualquer outro diretório;
- **Visualização dividida**: especialmente útil para trocar unidades entre painéis sem sair do navegador;

![root-locations-address](./public/changelog/assets/2.2.0/root-locations-address.webp)

### Extensões

#### APIs e visualizações de extensões

As extensões ganham mais recursos de integração com o aplicativo e novos componentes de interface.

- **Binários locais**: configure as dependências das extensões pela instalação automática ou selecionando manualmente os binários locais (`Extensões > Dependências`);
- **Requisições HTTP**: as extensões podem fazer requisições HTTP aos servidores permitidos pelo manifesto;
- **Controle da visualização**: as extensões podem aplicar preferências de disposição e ordenação no navegador (com a permissão de visualização);
- **API da área de transferência**: extensões podem ler e escrever na área de transferência (com permissão);
- **Visualização em lista e detalhes**: novo padrão de interface para extensões com uma lista pesquisável e um painel de detalhes;

![extension-local-binaries](./public/changelog/assets/2.2.0/extension-local-binaries.webp)

![extension-dependency-config](./public/changelog/assets/2.2.0/extension-dependency-config.webp)

![extension-list-detail](./public/changelog/assets/2.2.0/extension-list-detail.webp)

![extension-http-api](./public/changelog/assets/2.2.0/extension-http-api.webp)

### Novas configurações

- **Ativar seleção por caixa**: arraste em espaço vazio para seleção múltipla;
  `Configurações > Geral > Visualização de arquivos > Ativar seleção por caixa`
- **Aumentar espaços na visualização de arquivos**: adiciona mais espaço às listas e grades para facilitar a seleção;
  `Configurações > Geral > Visualização de arquivos > Aumentar espaços na visualização de arquivos`
- **Manter a janela de Visualização rápida na memória**: mantém a Visualização rápida carregada para abrir instantaneamente (usa cerca de 200 MB);
  `Configurações > Geral > Desempenho > Manter a janela de Visualização rápida na memória`
- **Manter a janela de impressão na memória**: mantém a janela de Impressão carregada para abrir instantaneamente (usa cerca de 200 MB);
  `Configurações > Geral > Desempenho > Manter a janela de impressão na memória`
- **Barra da área de transferência para imagens externas**: mostra a barra da área de transferência para imagens copiadas em outros aplicativos;
  `Configurações > Aparência da interface > Área de transferência`
- **Barra da área de transferência para caminhos externos**: mostra a barra da área de transferência para caminhos de arquivos copiados em outros aplicativos;
  `Configurações > Aparência da interface > Área de transferência`
- **Tamanho dinâmico do painel de informações**: adapta automaticamente o tamanho do painel; para desativar esta opção, redimensione-o manualmente;
  `Configurações > Aparência da interface > Painel de informações > Tamanho dinâmico do painel de informações`
- **Mostrar imagem em tamanho completo na pré-visualização do painel de informações**: mostra imagens em resolução completa no painel de informações;
  `Configurações > Aparência da interface > Painel de informações > Mostrar imagem em tamanho completo na pré-visualização do painel de informações`
- **Silenciar a pré-visualização de vídeo por padrão**: silencia as pré-visualizações de vídeo do painel de informações ao navegar;
  `Configurações > Aparência da interface > Painel de informações > Silenciar a pré-visualização de vídeo por padrão`
- **Reproduzir automaticamente as pré-visualizações de vídeo**: reproduz automaticamente vídeos no painel de informações quando selecionados;
  `Configurações > Aparência da interface > Painel de informações > Reproduzir automaticamente as pré-visualizações de vídeo`

### Novos atalhos

- **Propriedades nativas** (`Alt+Enter`): abre a janela nativa de Propriedades para os itens selecionados no Windows;

### Novos idiomas

- **Hebraico** (`עברית`): tradução completa com suporte a interfaces da direita para a esquerda (`Configurações > Geral > Idioma`);

### Melhorias de UX

#### Extração de arquivos

A extração de arquivos ZIP agora oferece suporte a arquivos criptografados e nomes de arquivo em codificações diferentes de UTF-8.

- **ZIP protegido por senha**: informe a senha do arquivo quando a extração exigir;
- **Codificação de nomes de arquivo**: escolha a codificação em `Opções de extração do arquivo`; a detecção automática tem prioridade e os grupos de codificações regionais ficam disponíveis como alternativas;

![archive-extraction-options](./public/changelog/assets/2.2.0/archive-extraction-options.webp)

![archive-extraction-encoding](./public/changelog/assets/2.2.0/archive-extraction-encoding.webp)

#### Ordenação em grade

A visualização em grade agora tem seus próprios controles de ordenação no menu de opções do navegador.

- **Ordenar por**: Nome, Itens, Tamanho, Modificado, Criado, Etiquetas, Tipo, Links e Status do link;
- **Direção**: crescente ou decrescente, armazenada separadamente da ordenação da lista;

![grid-sorting](./public/changelog/assets/2.2.0/grid-sorting.webp)

#### Extensões shell

O menu de contexto pode carregar em `Extensões shell` as ações modernas do shell registradas por outros aplicativos.

![shell-extensions](./public/changelog/assets/2.2.0/shell-extensions.webp)

#### Memória da sessão

As posições de rolagem e as abas ativas são restauradas quando você volta a uma página ou painel durante a mesma sessão.

#### Desempenho do navegador

A navegação por pastas grandes e conteúdos de mídia ficou mais rápida e consome menos memória.

- **Carregamento inicial**: os diretórios são exibidos mais rapidamente na primeira abertura;
- **Carregamento de ícones**: ícones personalizados e do sistema aparecem com menos atraso;
- **Rolagem da lista**: rolagem mais suave da lista em diretórios grandes;
- **Pré-visualizações de mídia**: pré-visualizações de imagem, GIF e vídeo são mais responsivas e usam menos memória;
- **Indexação**: indexação da pesquisa global mais estável;

#### Página inicial e menus de contexto

- **Desconectar**: desconecte unidades de rede ou removíveis pelo menu de contexto quando houver suporte do sistema;
- **Fechar todos os duplicados**: a opção `Fechar todos os duplicados` do menu de abas agora fecha todos os caminhos duplicados no espaço de trabalho, não apenas os duplicados da aba atual;
- **Desmarcar com o botão direito**: clicar com o botão direito em uma área vazia do navegador desfaz a seleção atual antes de abrir o menu de contexto do plano de fundo;
- **Ações da página inicial**: os menus de contexto da página inicial fecham após a escolha de uma ação, `Abrir em nova aba` abre o navegador e as novas abas rolam até ficarem visíveis;
- **Área de arraste da janela**: nas barras de título no estilo Linux, a área de arraste se estende sobre os botões da barra de ferramentas para facilitar o movimento da janela;

![window-drag-region](./public/changelog/assets/2.2.0/window-drag-region.webp)

### Melhorias na interface

- **Indicador do painel ativo**: indicação mais clara do painel ativo na barra de status quando a visualização dividida está ativa;
- **Painel de informações redimensionável**: arraste para redimensionar a largura do painel de informações e a divisão entre a pré-visualização e os detalhes;
- **Painel de informações compacto**: disposição mais compacta das propriedades no painel de informações;
- **Ações do menu de contexto**: `Editar cartão` é mostrado como botão de ação, com botões de ação menores no geral;
- **Estilo do navegador**: melhorias na disposição adaptativa, no estado ativo das abas na visualização dividida e na visualização de extensões da paleta de comandos;
- **Disposição RTL**: alinhamento mais limpo para idiomas da direita para a esquerda;

![resizable-info-panel](./public/changelog/assets/2.2.0/resizable-info-panel.webp)

![compact-info-panel](./public/changelog/assets/2.2.0/compact-info-panel.webp)

### Correções de bugs

- **Pesquisa por digitação**: corrigido um problema que impedia a ativação da pesquisa rápida em layouts de teclado não latinos;
- **Carregamento de diretórios**: corrigida a reordenação das entradas após o término do carregamento de um diretório;
- **Ícones personalizados**: eliminado o atraso perceptível no carregamento de ícones personalizados;
- **Cartões da grade**: corrigida a mudança de tamanho dos cartões durante o carregamento;
- **Barra de rolagem da grade**: corrigido um problema que deixava a barra de rolagem oculta atrás dos cabeçalhos fixos;
- **Seleção rápida**: corrigido um problema que às vezes abria o arquivo durante a seleção rápida;
- **Atalho do terminal**: corrigido um problema que fazia `Alt+T` abrir o terminal no diretório atual em vez da entrada selecionada;
- **Abrir arquivos**: corrigida a abertura de arquivos a partir do diretório de trabalho errado;
- **Compartilhamentos SMB**: corrigido um problema que impedia a abertura de arquivos em compartilhamentos SMB;
- **Caminhos WSL**: corrigido o tratamento dos caminhos UNC do host WSL no Windows, incluindo `//wsl.localhost` como lista virtual de distribuições;
- **Gerenciador de arquivos padrão**: a opção continua disponível em instalações diretas do Windows; a versão da Microsoft Store agora a mostra como indisponível;
- **AppImage (Linux)**: corrigido `Could not create default EGL display: EGL_BAD_PARAMETER`;
- **Instalação de extensões (Linux)**: corrigidas falhas ao instalar extensões distribuídas em vários arquivos;
- **Detalhes da extensão**: corrigido o alinhamento da página de visão geral;
- **Retomada do dispositivo**: corrigido um problema que deixava o aplicativo preso no estado de carregamento após a retomada do dispositivo;
- **Notificações de atualização**: corrigidas as notificações de versões ainda não lançadas;
- **RTL**: corrigidos vários problemas na disposição da direita para a esquerda;
- **Traduções**: corrigidos textos de tradução ausentes ou incorretos;

---

## [2.1.0] - May 2026

**Resumo:** Melhorias de desempenho do navegador, geração de miniaturas, temas fornecidos por extensões, impressão, pré-visualizações de arquivos, novos atalhos, melhorias no editor de endereços, reformulação do centro de status e aperfeiçoamento das abas e da navegação.

- [Novos recursos](#novos-recursos)
  - [Impressão](#impressão)
  - [Soltar arquivos nas abas](#soltar-arquivos-nas-abas)
  - [Pré-visualização de arquivos no painel de informações](#pré-visualização-de-arquivos-no-painel-de-informações)
  - [Colunas da lista do navegador](#colunas-da-lista-do-navegador)
- [Extensões](#extensões)
  - [Temas do app a partir de extensões](#temas-do-app-a-partir-de-extensões)
  - [Temas de ícones a partir de extensões](#temas-de-ícones-a-partir-de-extensões)
- [Novas configurações](#novas-configurações)
- [Novos atalhos](#novos-atalhos)
- [Melhorias de UX](#melhorias-de-ux)
  - [Desempenho em diretórios grandes](#desempenho-em-diretórios-grandes)
  - [Pesquisa rápida](#pesquisa-rápida)
  - [Editor de endereço](#editor-de-endereço)
  - [Centro de status](#centro-de-status)
  - [Navegação e abas](#navegação-e-abas)
  - [Gerenciamento de atalhos](#gerenciamento-de-atalhos)
- [Melhorias na interface](#melhorias-na-interface)
- [Correções de bugs](#correções-de-bugs)

### Novos recursos

#### Impressão

Imprima arquivos selecionados diretamente do navegador pelo menu de contexto, menu de ações ou `Ctrl+O`.

- **Formatos suportados**: imagens, PDF, formatos de texto;
- **Saída rápida**: feche a visualização de impressão com `Escape`;

![printing](./public/changelog/assets/2.1.0/printing.webp)

#### Soltar arquivos nas abas

Arraste arquivos ou pastas para as abas para movê-los ou copiá-los para o diretório de outra aba.

- **Abas como destino**: as abas se tornam destinos de soltar ao arrastar arquivos no navegador;
- **Ativação ao passar o mouse**: mantenha o ponteiro sobre uma aba durante o arraste para ativá-la antes de soltar os itens;
- **Abas divididas**: os grupos de abas de diretórios mantêm o comportamento normal como destino sem alterar a estrutura da visualização dividida;

![file-drop-to-tabs](./public/changelog/assets/2.1.0/file-drop-to-tabs.webp)

#### Pré-visualização de arquivos no painel de informações

O painel de informações agora pode mostrar pré-visualizações de todos os tipos de arquivo compatíveis com a Visualização rápida, não apenas de imagens e vídeos.

- **Pré-visualizações de mídia**: as imagens usam miniaturas geradas, os vídeos e áudios incluem controles nativos, e os PDFs são exibidos diretamente no painel;
- **Pré-visualizações de texto**: os arquivos de texto mostram uma pré-visualização compacta do texto decodificado, com um limite seguro de tamanho;
- **Alternativas**: os arquivos e pastas não compatíveis continuam exibindo ícones genéricos;

![info-panel-file-preview](./public/changelog/assets/2.1.0/info-panel-file-preview.webp)

#### Colunas da lista do navegador

A visualização em lista oferece mais colunas opcionais e um controle mais preciso dos metadados exibidos.

- **Coluna Criado**: mostrar e ordenar por data de criação;
- **Coluna Etiquetas**: mostrar etiquetas diretamente na lista e adicionar, remover ou editar etiquetas pela coluna;

![navigator-list-columns](./public/changelog/assets/2.1.0/navigator-list-columns.webp)

### Extensões

#### Temas do app a partir de extensões

As extensões agora podem fornecer temas de cores completos para o aplicativo. Os temas instalados por extensões aparecem no seletor de temas.

#### Temas de ícones a partir de extensões

As extensões agora podem fornecer temas de ícones do navegador para pastas e arquivos.

- **Escolhas separadas**: escolha temas de ícones de pastas e arquivos independentemente em `Configurações > Aparência da interface > Tema de ícones`;
- **Temas integrados e de extensões**: use os temas de ícones padrão do sistema ou qualquer tema fornecido por uma extensão ativada;
- **Correspondência de temas**: os temas fornecidos podem definir ícones conforme a extensão ou o nome do arquivo, o nome da pasta e seu estado expandido;

### Novas configurações

- **Texto da aba ativa em negrito**: deixa o título da aba ativa em negrito (`Configurações > Abas > Aparência das abas > Texto da aba ativa em negrito`);

![bold-active-tab-text-setting](./public/changelog/assets/2.1.0/bold-active-tab-text-setting.webp)

### Novos atalhos

- **Alternar visualização dividida** (`Ctrl+S`): mostrar ou ocultar a visualização dividida no navegador;
- **Restaurar aba fechada** (`Ctrl+Shift+T`): restaurar o grupo de abas fechado mais recentemente;
- **Criar arquivo / diretório** (`Ctrl+Shift+M` / `Ctrl+Shift+N`): criar um novo arquivo ou diretório no diretório atual;
- **Imprimir arquivo selecionado** (`Ctrl+O`): imprimir o arquivo selecionado;
- **Abrir caminho copiado** (`Ctrl+Shift+V`): abrir um caminho válido da área de transferência;
- **Trocar páginas** (`Alt+1` - `Alt+5`): alternar entre Início, Navegador, Painel, Configurações e Extensões;
- **Navegar no histórico do diretório** (`Alt+Left` / `Alt+Right`): voltar ou avançar no histórico do navegador;
- **Navegar para o diretório pai** (`Alt+Up`): ir para o diretório pai;
- **Botões de histórico do mouse** (`Mouse Button 4` / `Mouse Button 5`): navegar para trás e para frente com os botões laterais do mouse;

![create-file-directory-shortcuts](./public/changelog/assets/2.1.0/create-file-directory-shortcuts.webp)

![navigator-shortcuts](./public/changelog/assets/2.1.0/navigator-shortcuts.webp)

### Melhorias de UX

#### Desempenho em diretórios grandes

A navegação, a pesquisa rápida e as pastas com muitos arquivos de mídia ficam mais responsivas e consomem menos memória.

- **Miniaturas geradas**: as miniaturas de imagens e vídeos são geradas em tamanhos menores, em vez de carregar o arquivo de mídia completo em cada cartão;
- **Imagens progressivas**: os cartões de imagem na grade podem mostrar uma miniatura borrada de baixa resolução antes que a miniatura final esteja pronta;
- **Cancelamento de miniaturas**: a geração de miniaturas pode ser cancelada quando a pasta ou as entradas visíveis mudam;
- **Desempenho de renderização**: entradas de diretórios grandes usam renderização mais eficiente e a Visualização rápida usa miniaturas geradas com uma lista virtual;

![low-res-image-thumbnail-preview](./public/changelog/assets/2.1.0/low-res-image-thumbnail-preview.webp)

#### Pesquisa rápida

A pesquisa rápida agora tem dois modos: passivo e ativo:

- **Modo passivo**: é ativado automaticamente quando você começa a digitar, filtra as entradas sem mover o foco para o campo de pesquisa e permite continuar navegando;
- **Modo ativo**: é ativado com `Ctrl+F`, move o foco para o campo de pesquisa e impede a navegação, mas permite controlar com mais precisão o texto digitado;

Outras alterações:

- **Digitar para filtrar**: digitar teclas alfanuméricas agora sempre inicia a pesquisa rápida (modo passivo) no painel ativo;
- **Navegação por teclado**: o primeiro item correspondente é selecionado automaticamente;
- **Painel flutuante**: o painel de pesquisa rápida está mais compacto e não encobre os itens do diretório;

![quick-search](./public/changelog/assets/2.1.0/quick-search.webp)

#### Editor de endereço

O editor de endereços agora funciona como uma ferramenta mais versátil para abrir caminhos.

- **Arquivos e diretórios**: abra arquivos e também diretórios pelo editor de endereços;
- **Caminhos frequentes**: mude para um modo voltado à abertura rápida dos caminhos usados com frequência;
- **Sugestões**: navegue por entradas de diretório, correspondências exatas, caminhos recentes, itens etiquetados, pastas do usuário e unidades do sistema;
- **Ações do teclado**: navegue para trás, para a frente ou para o diretório pai e mostre uma entrada na pasta que a contém;

![address-editor](./public/changelog/assets/2.1.0/address-editor.webp)

#### Centro de status

O centro de status agora é um controle compacto da barra de ferramentas que organiza as operações com mais clareza.

- **Contagem de operações ativas**: o botão da barra de ferramentas se expande para mostrar quantas operações estão em andamento;
- **Grupos de operações**: operações ativas e concluídas são separadas, com as concluídas em uma seção recolhível;
- **Cancelar tudo**: cancele operações ativas em paralelo pelo cabeçalho da seção;
- **Cartões de operações**: os cartões mostram com mais clareza o tipo e o status, como `Copiar | Sucesso` ou `Arquivo | Erro`;
- **Recuperação da área de transferência**: ao colar, a área de transferência é limpa assim que a operação entra na fila e restaurada se ela falhar;

![status-center](./public/changelog/assets/2.1.0/status-center.webp)

#### Navegação e abas

A navegação e o comportamento das abas ficam mais previsíveis.

- **Unidades da barra lateral**: clicar em uma unidade na barra lateral de navegação a abre na aba atual;
- **Diretório atual**: o segmento do endereço que corresponde ao diretório atual fica mais destacado e permite abrir o menu de contexto com o botão direito;
- **Abas fechadas**: as abas restauradas voltam à posição anterior, preservam caminhos renomeados e redirecionam para a página inicial se o caminho tiver sido excluído;
- **Disposição responsiva**: os botões de navegação da barra de ferramentas recolhem mais cedo, as barras de endereço da visualização dividida passam para uma segunda linha em painéis muito estreitos e as abas compactas mantêm uma altura consistente;

![nav-sidebar-drive-current-tab](./public/changelog/assets/2.1.0/nav-sidebar-drive-current-tab.webp)

![current-directory-address-bar](./public/changelog/assets/2.1.0/current-directory-address-bar.webp)

#### Gerenciamento de atalhos

O editor de atalhos agora permite gerenciar conflitos e personalizações com mais clareza.

- **Vários atalhos**: atribua vários atalhos a uma ação;
- **Atalhos não atribuídos**: remova a atribuição de atalhos;
- **Substituição em caso de conflito**: substitua um atalho em conflito diretamente no aviso;
- **Menu da lista de atalhos**: gerencie atalhos por um menu de contexto na lista de atalhos;

![shortcut-editor](./public/changelog/assets/2.1.0/shortcut-editor.webp)

#### Arrastar e soltar

Agora é possível iniciar o arraste para outro aplicativo mesmo alternando entre janelas com `Alt+Tab`; não é mais necessário mover o ponteiro para fora da janela.

### Melhorias na interface

- **Anel de seleção**: melhoradas a opacidade e a distância do anel de seleção, o estilo do cabeçalho do painel e a indicação de foco pelo teclado;
- **Barra de abas**: melhorados os estilos da barra de abas e a legibilidade da aba ativa;
- **Seleção de tema**: melhorada a aparência do seletor de temas;
- **Acesso rápido**: refinado o estilo do painel de acesso rápido;
- **Tela de inicialização**: adicionada uma tela de abertura durante a inicialização do aplicativo;
- **Visibilidade dos painéis flutuantes**: melhorada a visibilidade dos elementos translúcidos;
- **Dicas**: adicionadas dicas a mais botões da barra de ferramentas;
- **Traduções**: melhorados os textos em japonês e vietnamita e reorganizada a estrutura dos idiomas;

![selection-ring](./public/changelog/assets/2.1.0/selection-ring.webp)

![tab-bar-styles](./public/changelog/assets/2.1.0/tab-bar-styles.webp)

![narrow-window-layout](./public/changelog/assets/2.1.0/narrow-window-layout.webp)

### Correções de bugs

- **Unidades mapeadas**: corrigido o arraste de arquivos de unidades de rede mapeadas para outros aplicativos;
- **Rolagem por teclado**: corrigido um problema que deixava a primeira linha oculta atrás do cabeçalho fixo;
- **Congelamento na inicialização**: corrigidos congelamentos raros de vários minutos no Windows, causados por chamadas síncronas lentas ao sistema durante a inicialização e a verificação de atualizações;
- **Extração de arquivos**: preservadas as permissões de arquivo do Unix durante a extração;
- **HTTP de extensões**: restaurado o tratamento permanente de respostas diferentes de 2xx, e as esperas entre novas tentativas agora podem ser canceladas;
- **Paleta de comandos**: corrigido o botão da barra de ferramentas quando seu atalho era personalizado;
- **Seleção por intervalo na grade**: corrigido um problema que selecionava entradas fora do intervalo indicado;
- **Menus de contexto**: corrigidos os menus do item selecionado e do diretório atual que permaneciam abertos após a escolha de uma ação;
- **Registro de atalhos**: corrigidos erros de registro após o recarregamento da janela;
- **Aplicação de tema**: corrigido um problema que impedia a aplicação dos temas selecionados em todas as janelas;
- **Movimentações no macOS**: corrigido o tratamento de movimentações entre volumes e ativado o uso de pacotes de aplicativos como destino;
- **Gerenciador de arquivos padrão**: a restauração do registro do Windows ficou mais segura quando a ativação do gerenciador de arquivos padrão falha ou quando os valores anteriores do sistema são recuperados;

![keyboard-scroll-floating-header](./public/changelog/assets/2.1.0/keyboard-scroll-floating-header.webp)

---

## [2.0.0-beta.3] - April 2026

**Resumo:** Sistema de extensões com marketplace, compartilhamento de arquivos em rede local, menu de acesso rápido, arquivos zip, unidades WSL, edição de etiquetas, melhorias na visualização rápida e pesquisa, melhorias nos efeitos visuais e muitas melhorias de UX e estabilidade.

- [Novos recursos](#novos-recursos)
  - [Sistema de extensões](#sistema-de-extensões)
  - [Gerenciador de arquivos padrão](#gerenciador-de-arquivos-padrão)
  - [Compartilhamento em rede local](#compartilhamento-em-rede-local)
  - [Menu de acesso rápido](#menu-de-acesso-rápido)
  - [Arquivos Zip](#arquivos-zip)
  - [Detecção de unidades WSL](#detecção-de-unidades-wsl)
  - [Edição de etiquetas](#edição-de-etiquetas)
  - [Atualizações integradas](#atualizações-integradas)
  - [Copiar caminho](#copiar-caminho)
  - [Fechar abas duplicadas](#fechar-abas-duplicadas)
  - [Menus de contexto Home e Painel](#menus-de-contexto-home-e-painel)
  - [Modo de mesclagem dos efeitos visuais](#modo-de-mesclagem-dos-efeitos-visuais)
- [Novas configurações](#novas-configurações)
- [Novos atalhos](#novos-atalhos)
- [Novos idiomas](#novos-idiomas)
- [Melhorias de UX](#melhorias-de-ux)
  - [Melhorias na visualização rápida](#melhorias-na-visualização-rápida)
  - [Melhorias na pesquisa rápida](#melhorias-na-pesquisa-rápida)
  - [Operações de arquivos](#operações-de-arquivos)
  - [Efeitos visuais](#efeitos-visuais)
- [Melhorias na interface](#melhorias-na-interface)
- [Correções de bugs](#correções-de-bugs)

### Novos recursos

#### Sistema de extensões

Sistema completo de extensões com marketplace aberto.

- **Marketplace**: navegue, instale e gerencie extensões do marketplace;
- **Instalação local**: você pode instalar extensões de uma pasta local;
- **Paleta de comandos**: nova forma de ativar comandos do aplicativo e das extensões;
- **Capacidades**: extensões podem registrar atalhos locais e globais, itens do menu de contexto, configurações, páginas inteiras e comandos;
- **Versionamento**: você pode instalar diferentes versões de extensões e ativar a atualização automática;
- **Localização**: extensões podem fornecer traduções para diferentes idiomas;
- **Gerenciamento de binários**: extensões podem usar binários (ffmpeg, deno, node, yt-dlp, 7z e qualquer outro binário existente);
- **Execução isolada**: extensões são executadas em sandboxes ESM isoladas com permissões granulares;

#### Gerenciador de arquivos padrão

Agora você pode definir o SFM como gerenciador de arquivos padrão no Windows (`Configurações > Experimental`). Quando esta configuração está ativada, a maioria das ações do sistema em arquivos será direcionada para o SFM:

- Ícone do aplicativo Explorador de Arquivos;
- Atalho `Ctrl+E`;
- Revelar arquivo na pasta;
- Mostrar downloads (quando você baixa um arquivo no navegador);
- Comandos do terminal: "start {path}", "code {path}", etc.
- E mais;

Visualizações nativas do sistema como "Lixeira", "Painel de Controle" e outros programas profundamente integrados são delegados ao Explorador de Arquivos nativo.

#### Compartilhamento em rede local

Compartilhe e transmita arquivos e diretórios pela sua rede local diretamente do aplicativo.

Acesse o compartilhamento em rede local pelo botão da barra de ferramentas no navegador ou pelo menu de contexto em qualquer arquivo ou diretório. Quando um compartilhamento está ativo, um código QR e URLs compartilháveis são exibidos. Dois modos estão disponíveis:

- **Transmissão**: transmita arquivos e diretórios para qualquer dispositivo na sua rede via um navegador web;
- **FTP**: compartilhe arquivos via FTP para acesso direto de outros aplicativos. Você pode tanto baixar quanto enviar arquivos de e para o computador a partir de outro dispositivo;

#### Menu de acesso rápido

O botão "Painel" na barra lateral agora funciona como um menu de acesso rápido. Ao passar o mouse sobre ele, um painel se abre mostrando seus Favoritos e itens Etiquetados.

Todos os itens no painel são entradas reais de diretório — você pode arrastar e soltar itens para dentro e para fora, abrir menus de contexto com o clique direito e executar qualquer operação padrão de arquivos.

Pode ser desativado em `Configurações > Aparência da interface > Abrir painel de acesso rápido ao passar o mouse`.

#### Arquivos Zip

Comprima e extraia arquivos zip diretamente do menu de ações do navegador de arquivos:

- **Extrair**: extraia um arquivo `.zip` para o diretório atual ou para uma pasta nomeada;
- **Comprimir**: comprima arquivos e diretórios selecionados em um arquivo `.zip`;

#### Detecção de unidades WSL

No Windows, o aplicativo agora detecta automaticamente as distribuições WSL instaladas e exibe suas unidades no navegador, permitindo que você navegue pelos sistemas de arquivos WSL nativamente.

#### Edição de etiquetas

Agora você pode editar nomes e cores das etiquetas. Abra o seletor de etiquetas em qualquer arquivo ou diretório para renomear etiquetas, alterar sua cor ou excluí-las.

#### Atualizações integradas

Agora você pode baixar e instalar atualizações diretamente da notificação de atualização sem sair do aplicativo.

#### Copiar caminho

Adicionada a opção "Copiar caminho" ao menu de contexto de arquivos e diretórios.

#### Fechar abas duplicadas

Adicionada a capacidade de fechar abas duplicadas na barra de abas, removendo todas as abas que apontam para o mesmo diretório.

#### Menus de contexto Home e Painel

Os itens na página inicial e no painel agora têm menus de contexto completos, correspondendo à funcionalidade disponível no navegador.

### Novas configurações

- **Mostrar banner de mídia da home**: mostrar ou ocultar o banner de mídia da página inicial (`Configurações > Aparência da interface > Banner de mídia da página inicial`);
- **Atraso das dicas**: configurar o atraso antes do aparecimento das dicas (`Configurações > Aparência da interface > Dicas`);
- **Tempo relativo**: exibir timestamps recentes em formato relativo, ex. "5 min atrás" (`Configurações > Geral > Data / hora`);
- **Formato de data e hora**: configurar formato do mês, formato regional, relógio de 12 horas, segundos e milissegundos (`Configurações > Geral > Data / hora`);
- **Desfoque do fundo dos diálogos**: definir a intensidade do desfoque para o fundo dos diálogos (`Configurações > Aparência da interface > Configurações de estilo`);
- **Filtros de brilho e contraste**: ajustar os filtros de estilo de brilho e contraste para a interface do aplicativo (`Configurações > Aparência da interface > Configurações de estilo`);
- **Brilho da mídia de sobreposição**: ajustar o brilho da mídia de sobreposição dos efeitos visuais (`Configurações > Aparência da interface > Efeitos visuais`);
- **Modo de mesclagem dos efeitos visuais**: ajustar o modo de mesclagem para efeitos visuais, permitindo escolher como a mídia de fundo se mescla com a interface do aplicativo (`Configurações > Aparência da interface > Efeitos visuais`);
- **Pausar vídeo de fundo**: pausar o banner da home e o vídeo de fundo quando o aplicativo está inativo ou minimizado (`Configurações > Aparência da interface > Efeitos visuais`);
- **Gerenciador de arquivos padrão**: definir Sigma File Manager como o explorador de arquivos padrão no Windows (`Configurações > Experimental`);
- **Iniciar no login do sistema**: iniciar automaticamente o aplicativo quando você faz login no seu sistema (`Configurações > Geral > Comportamento na inicialização`);

### Novos atalhos

- **Copiar caminho do diretório atual** (`Ctrl+Shift+C`): copiar o caminho do diretório atual para a área de transferência;
- **Recarregar o diretório atual** (`F5`): atualizar a lista de arquivos do navegador;
- **Aumentar / diminuir zoom** (`Ctrl+=` / `Ctrl+-`): aumentar ou diminuir o zoom da interface;
- **Tela cheia** (`F11`): alternar o modo de tela cheia;

### Novos idiomas

- **Hindi**;
- **Urdu**;

### Melhorias de UX

#### Melhorias na visualização rápida

- **Navegação de mídia**: navegue entre os arquivos no diretório atual sem fechar a visualização rápida;
- **Pré-visualização de arquivos de texto**: pré-visualização melhorada de arquivos de texto com detecção correta de codificação, edição em linha e renderização de markdown;

#### Melhorias na pesquisa rápida

- **Todas as propriedades**: pesquise por qualquer propriedade do arquivo — nome, tamanho, contagem de itens, modificado, criado, acessado, caminho ou tipo MIME (ex. `modified: today`, `mime: image`);
- **Intervalos de tamanho**: filtre por tamanho usando comparações e intervalos (ex. `size: >=2mb`, `size: 1mb..10mb`);

#### Operações de arquivos

- **Segurança na resolução de conflitos**: melhorada a segurança dos arquivos na janela de resolução de conflitos para prevenir perda acidental de dados;
- **Colagem de uso único**: itens copiados só podem ser colados uma vez, prevenindo colagens duplicadas acidentais;
- **Copiar texto**: permite copiar texto da interface com `Ctrl+C` quando nenhum arquivo está selecionado;

#### Efeitos visuais

- **Gerenciador de fundo**: adicionado gerenciador de fundo na página de configurações para personalização centralizada do fundo;
- **Redefinição dos efeitos de fundo**: adicionado um botão de redefinição para as configurações de efeitos de fundo;

#### Outro

- **Redução do tamanho do aplicativo**: reduzido o tamanho do pacote do aplicativo excluindo fundos integrados de alta resolução e usando pré-visualizações comprimidas no editor do banner de mídia;
- **Pesquisa global**: exibição de um botão "mostrar configurações" no estado vazio e aumento da profundidade de pesquisa padrão;
- **Atalhos do Windows**: arquivos `.lnk` agora abrem seu destino no navegador em vez de serem executados externamente;
- **Painel**: melhorado o layout da seção de etiquetas;
- **Menu de contexto da barra de endereços**: adicionado menu de contexto aos itens da barra de endereços;
- **Menu de contexto do navegador**: mostrar menu de contexto ao clicar em uma área vazia no navegador;
- **Abrir em nova aba**: abrir diretórios em uma nova aba com o clique do botão do meio do mouse;
- **Rolagem das abas**: novas abas adicionadas rolam automaticamente para ficarem visíveis;
- **Foco dos menus**: os menus não retornam mais o foco para o botão de ativação quando são fechados com um clique externo;
- **Fechar pesquisa**: fechar a pesquisa global com `Escape`;
- **Inicialização mais rápida**: melhoria ligeira na velocidade de inicialização do aplicativo pré-carregando as configurações em Rust;
- **Diretórios do usuário**: adicionada a capacidade de adicionar e remover diretórios do usuário na página inicial;
- **Limites das listas**: diminuídos os limites para entradas frequentes e de histórico para melhorar o desempenho;

### Melhorias na interface

- **Ícones da barra de ferramentas**: cores unificadas dos ícones da barra de ferramentas em todo o aplicativo;
- **Animações dos cartões**: adicionados efeitos de escalonamento e aparecimento gradual aos cartões;
- **Tema claro**: melhoradas as cores e o contraste do tema claro;
- **Estabilidade na inicialização**: melhorada a estabilidade visual durante a inicialização do aplicativo para reduzir a cintilação;
- **Notificações**: melhorado o design das notificações para maior consistência;
- **Rolagem automática das abas**: rolagem automática da aba selecionada para ficar visível ao abrir a página do navegador;
- **Rótulos do caminho raiz**: normalizados os rótulos do caminho raiz nas abas e no painel de informações;
- **Traduções**: melhoradas as traduções em todo o aplicativo;

### Correções de bugs

- Corrigido o congelamento da interface ao copiar ou mover muitos itens; adicionado progresso das operações de arquivos ao centro de estado;
- Corrigido o congelamento da interface ao excluir muitos itens; adicionado progresso da exclusão ao centro de estado;
- Corrigido o menu de contexto na visualização em grade que não abria para o diretório atual quando outro item já tinha um menu aberto;
- Corrigido o painel de informações que não exibia todas as informações do diretório atual;
- Corrigidos os atalhos do aplicativo sendo registrados na janela de visualização rápida em vez de apenas na janela principal;
- Corrigido o tratamento de arquivos arrastados de navegadores web;
- Corrigidos os nomes de arquivos de URLs externos soltos que não mantinham segmentos válidos;
- Corrigido o banner da home sendo arrastável;
- Corrigido o cache de ícones do sistema não sendo indexado por caminho de arquivo, causando ícones incorretos;
- Corrigidas entradas raiz do Windows inacessíveis aparecendo no navegador;
- Corrigidos atalhos personalizados não identificados em alguns layouts de teclado;
- Corrigidas conexões SSHFS no Linux;
- Corrigida a barra de endereços criando entradas duplicadas no histórico ao clicar no breadcrumb;
- Corrigidos os resultados da pesquisa global não respondendo à navegação por teclado;
- Corrigidos os resultados da pesquisa global não abrindo ao clicar;
- Corrigido o status da pesquisa global não sincronizando após a indexação incremental;
- Corrigido o arrastar e soltar de arquivos para fora não funcionando em alguns aplicativos;
- Corrigido o design inconsistente dos emblemas de atalhos em todo o aplicativo;
- Corrigida a visibilidade das colunas do navegador em painéis estreitos;

---

## [2.0.0-beta.2] - February 2026

**Resumo:** Atalhos globais, novas configurações, novos recursos, filtragem de arquivos melhorada, barra de endereços melhorada, melhorias no banner da home e correções de bugs.

### Atalhos globais

Agora você pode usar atalhos de teclado para interagir com o aplicativo mesmo quando ele não está em foco.

Atalhos adicionados:

- `Win+Shift+E` para mostrar e focar a janela do aplicativo;

### Novas configurações

Adicionada configuração para escolher o que acontece quando a última aba é fechada.

![Configuração fechar última aba](./public/changelog/assets/beta-2/setting-close-last-tab.png)

### Novos recursos

Adicionados novos recursos em pré-visualização:

- Locais de rede: permite conectar um local de rede (SSHFS (SSH) / NFS / SMB / CIFS);
- [Linux] Montagem de unidades: permite desmontar locais;

### Filtro de arquivos

O filtro de arquivos foi melhorado:
- Agora quando você muda de diretório, ele limpa e fecha automaticamente;
- O recurso "filtrar ao digitar" é ativado no painel selecionado, não no primeiro;

### Barra de endereços

- Design melhorado e lógica de auto-completar;
- Os divisores do caminho agora são menus suspensos que fornecem navegação rápida para qualquer diretório pai;

![Menus dos divisores](./public/changelog/assets/beta-2/divider-menus.png)

### Banner da home / Efeitos de fundo

- Design melhorado do editor de banner de mídia:
  - O menu de opções do banner de mídia agora abre para baixo para evitar obscurecer a visualização;
  - Agora você pode clicar fora para fechar o editor de posição do fundo;
  - Campo de URL movido acima dos fundos personalizados;
- Imagens/vídeos personalizados podem ser usados nos efeitos visuais de fundo;
- Removidas algumas imagens padrão do banner de mídia;
- Adicionada nova imagem de banner "Exile by Aleksey Hoffman";

### Melhorias de UX

- O aplicativo restaura a posição anterior da janela ao iniciar;
- A aba atual agora pode ser fechada com o atalho `Ctrl+W` ou clique do botão do meio do mouse;
- Aumentado o tamanho dos ícones de arquivos na visualização em grade;

### Correções de bugs

- Corrigido o movimento de arquivos entre abas que às vezes os movia para o local errado;
- Corrigido o navegador que às vezes mostrava ícones de sistema errados para diretórios;
- Corrigida a criação de múltiplas instâncias do aplicativo e da bandeja do sistema;
- Corrigido o menu de extensões shell que buscava dados periodicamente, forçando a lista a rolar para o topo o tempo todo;

## [2.0.0-beta.1] - February 2026

**Resumo:** Grandes melhorias de usabilidade e design incluindo navegação por teclado, novos atalhos, abertura no terminal, atualização automática de diretórios, arrastar e soltar e melhorias na pesquisa e nas visualizações em lista.

### Navegação por teclado

Navegue pelos arquivos usando o teclado com suporte completo para layouts em grade e lista e visualização dividida.

- Teclas de seta para navegação espacial na visualização em grade e navegação sequencial na visualização em lista;
- Enter para abrir o diretório ou arquivo selecionado, Backspace para voltar;
- Ctrl+Esquerda / Ctrl+Direita para alternar o foco entre os painéis da visualização dividida;
- Ctrl+T para abrir o diretório atual em uma nova aba;
- Todos os atalhos de navegação são personalizáveis em Configurações > Atalhos;

### Atualização automática de diretórios

A visualização do navegador atualiza automaticamente quando arquivos são criados, excluídos, renomeados ou modificados no diretório atual.

- Os tamanhos dos arquivos atualizam automaticamente quando alterados por aplicativos externos;
- Monitoramento eficiente do sistema de arquivos com debouncing para evitar atualizações excessivas;
- Atualizações inteligentes baseadas em diferenças que só alteram itens afetados, preservando a posição de rolagem e a seleção;

### Arrastar e soltar

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/beta-1/drag-and-drop.mp4"></video>

Agora você pode arrastar arquivos e pastas para copiá-los/movê-los facilmente. Arraste entre painéis, de ou para listas de resultados de pesquisa, de ou para aplicativos externos.

### Conflitos de cópia

Adicionada janela modal para fácil resolução de conflitos de cópia/movimentação.

### Atualização automática

Adicionada verificação automática de atualizações (pode ser controlada nas configurações).

### Editor de mídia do banner da home

Adicionado editor para personalização do banner da página inicial. Agora você pode enviar imagens e vídeos personalizados (são suportados tanto arquivos locais quanto URLs remotos)

### Melhorias na visualização em lista

- Design melhorado e corrigidos pequenos incômodos;
- Adicionada personalização da visibilidade das colunas: escolha quais colunas exibir;
- Adicionada ordenação por colunas: clique nos cabeçalhos das colunas para ordenar as entradas;
- O layout padrão do navegador foi alterado para visualização em lista;

### Melhorias na pesquisa global

- Layout e design atualizados com suporte para arrastar e soltar;
- A pesquisa agora está disponível enquanto as unidades ainda estão sendo indexadas;

### Abrir no terminal

Abra diretórios no seu terminal preferido diretamente do menu de contexto.

- Detecção automática de terminais instalados no Windows, macOS e Linux;
- O Windows Terminal mostra todos os perfis de shell configurados com ícones dos executáveis;
- O terminal padrão do Linux é auto-detectado e mostrado primeiro;
- Inclui modos normal e administrador/elevado;
- Atalho padrão: Alt+T;

### Localização

- Adicionado idioma esloveno (graças a: @anderlli0053);

### Melhorias de UI / UX

- Adicionado seletor de fontes: escolha a fonte da interface entre as fontes do sistema instaladas;
- Adicionado menu "Criar novo" para criar rapidamente arquivos ou diretórios;
- Exibição de uma visualização de estado vazio ao navegar para diretórios vazios;
- A barra de status mostra o total de itens com contagem oculta quando a lista está filtrada;
- Itens recém-criados, copiados e movidos rolam automaticamente para ficarem visíveis;
- Barra de ferramentas da área de transferência exibida uma vez abaixo dos painéis em vez de em cada painel;
- Design simplificado da janela de renomeação;
- Ícones responsivos da barra de ferramentas que se recolhem em um menu suspenso em janelas pequenas;
- Removida a aba "Navegação" vazia das configurações;
- Renomear um diretório agora atualiza seu caminho em todas as abas, espaços de trabalho, favoritos, etiquetas, histórico e itens frequentes;
- Excluir um arquivo ou diretório agora o remove de todas as listas armazenadas e navega as abas afetadas para a home;
- Caminhos inexistentes nos favoritos, etiquetas, histórico e itens frequentes agora são limpos automaticamente na inicialização;

### Correções de bugs

- Corrigido o status de indexação da pesquisa global não atualizando em tempo real;
- Corrigido o painel da visualização dividida não atualizando quando seu diretório é excluído ou renomeado do outro painel;
- Corrigidas as abas carregando com erro quando seu caminho armazenado não existe mais;
- Corrigidos os ícones do sistema mostrando o mesmo ícone para todos os arquivos do mesmo tipo em vez de ícones únicos por arquivo;
- Corrigidos os atalhos de teclado não funcionando no segundo painel da visualização dividida;
- Corrigidos os atalhos de teclado parando de funcionar após a navegação entre páginas;
- Corrigido vazamento de memória com ouvintes de tecla do filtro não limpos na desmontagem;
- Linux: adicionado suporte para recuperação do aplicativo padrão no menu "abrir com";

---

## [2.0.0-alpha.6] - January 2026

**Resumo:** Janela de Novidades, Visualização rápida, melhorias no menu de contexto e novas configurações.

### Janela de Novidades

Uma janela de registro de alterações que mostra novos recursos e melhorias para cada versão.

- Aparece automaticamente após atualizações (pode ser desativado);
- Navegue por todas as versões;
- Veja descrições detalhadas e capturas de tela para cada recurso;

### Visualização rápida

Pré-visualize arquivos sem abri-los completamente usando uma janela de pré-visualização leve.

- Pressione `Espaço` ou a opção "Visualização rápida" no menu de contexto para visualizar rapidamente os arquivos;
- Feche instantaneamente com `Espaço` ou `Escape`.
- Suporta imagens, vídeos, áudio, arquivos de texto, PDFs e mais;

<video width="100%" mute autoplay loop controls src="./public/changelog/assets/alpha-6/quick-view.mp4"></video>

### Cálculo do tamanho dos diretórios

- O tamanho dos diretórios agora é calculado automaticamente;
- Você pode ver o tamanho total de todos os diretórios, incluindo todos os subdiretórios e arquivos, assim que abrir qualquer diretório;

![Abrir com](./public/changelog/assets/alpha-6/size.png)

### Novas opções do menu de contexto

#### Abrir com

- Escolha qual aplicativo usar para abrir um arquivo;
- Configure predefinições personalizadas para abrir arquivos em aplicativos com parâmetros;
- Visualize todos os aplicativos compatíveis para qualquer tipo de arquivo;
- Defina aplicativos padrão para tipos de arquivos específicos;

![Abrir com](./public/changelog/assets/alpha-6/open-with.png)

#### Extensões do shell

- Acesse itens do menu de contexto do shell do Windows;
- Acesse extensões do shell de terceiros (7-Zip, Git, etc.);

![Extensões do shell](./public/changelog/assets/alpha-6/shell-extensions.png)

### Novas configurações

#### Detecção de unidades

- Foca o aplicativo quando dispositivos removíveis são conectados (pode ser desativado);
- Controle o comportamento de abertura automática do Explorador do Windows para unidades removíveis;

#### Filtrar ao digitar

Comece a digitar em qualquer lugar no navegador para filtrar instantaneamente os itens no diretório atual;

#### Atalho de pesquisa nas configurações

Novo atalho de teclado para acesso rápido à pesquisa nas configurações;

#### Dados estatísticos do usuário

- Adicionada seção de configurações de estatísticas;
- Na página do painel você pode ver, navegar, limpar o histórico, favoritos e itens usados com frequência;

### Melhorias na pesquisa

Pesquisa global melhorada com um sistema híbrido indexado + direto para resultados mais confiáveis e atualizados.

- As pesquisas agora levam consistentemente menos de 1 segundo (~1 TB de unidade cheia), não importa onde os arquivos estejam nas suas unidades;
- Quando você pesquisa nos seus "caminhos prioritários" (os que você abre com frequência), obtém resultados instantaneamente e encontra os arquivos mesmo que tenham acabado de ser criados e ainda não tenham sido indexados.

#### Os caminhos prioritários incluem:
- Diretórios do usuário: Downloads, Documentos, Área de Trabalho, Imagens, Vídeos, Música;
- Favoritos;
- Abertos recentemente;
- Usados com frequência;
- Etiquetados;

---

## [2.0.0-alpha.5] - January 2026

**Resumo:** Operações de arquivos, pesquisa global e personalização de atalhos.

### Pesquisa global

Pesquisa poderosa em todo o disco que indexa e pesquisa arquivos em todas as suas unidades. Inclui correspondência aproximada para encontrar arquivos mesmo com erros de digitação, re-indexação automática periódica, indexação prioritária para diretórios usados com frequência e varredura paralela opcional para indexação mais rápida.

![Pesquisa global](./public/changelog/assets/alpha-5/search.png)

### Operações de arquivos

Suporte completo a operações de arquivos com funcionalidades de copiar, mover e excluir incluindo rastreamento de progresso. Inclui também renomeação de arquivos e pastas no local.

### Editor de atalhos

Personalize todos os atalhos de teclado no aplicativo. Visualize as associações atuais, detecte conflitos e restaure os padrões.

### Melhorias no navegador

Adicionada opção para exibir ícones nativos do sistema para arquivos e diretórios em vez de glifos minimalistas. As abas de navegação das configurações agora ficam fixas no topo da página durante a rolagem.

---

## [2.0.0-alpha.4] - January 2026

**Resumo:** Página inicial, efeitos visuais e opções de personalização do usuário.

### Página inicial

Uma bela página inicial com um banner de mídia animado, lista de unidades e acesso rápido a diretórios comuns do usuário como Documentos, Downloads, Imagens e mais.

### Efeitos visuais

Seção de efeitos visuais personalizáveis nas configurações que adiciona desfoque, opacidade e efeitos de ruído ao fundo do aplicativo. Suporta configurações diferentes para cada página.

### Editor de diretórios do usuário

Personalize seus cartões de diretórios do usuário com títulos, ícones e caminhos personalizados. Personalize a aparência dos seus diretórios de acesso rápido na página inicial.

### Editor de posição do banner

Ajuste com precisão a posição dos fundos do banner da página inicial. Ajuste zoom, posicionamento horizontal e vertical para o visual perfeito.

### Melhorias nas configurações

- A pesquisa nas configurações agora funciona em qualquer idioma, não apenas no atual;
- O aplicativo restaura a última aba de configurações visitada ao recarregar em vez de abrir a primeira toda vez;

---

## [2.0.0-alpha.3] - December 2025

**Resumo:** Visualização do navegador com abas, espaços de trabalho e um novo sistema de design.

### Visualização do navegador

A experiência principal de navegação de arquivos com um sistema moderno de abas com suporte a espaços de trabalho, um novo design da barra de ferramentas da janela com controles integrados e navegação de painel duplo para gerenciamento eficiente de arquivos.

### Miniaturas de vídeo

Adicionadas miniaturas de pré-visualização para arquivos de vídeo no navegador.

### Migração do sistema de design

Migração do aplicativo de Vuetify para Sigma-UI para um design mais espaçoso e moderno com melhor qualidade de código.

---

## [2.0.0-alpha.1] - January 2024

**Resumo:** Reescrita completa usando tecnologias modernas.

### Migração Tauri

Sigma File Manager v2 foi reconstruído do zero usando Vue 3 Composition API, TypeScript e Tauri v2. O tamanho de instalação do aplicativo foi reduzido de 153 MB para apenas 4 MB no Windows. O tamanho do aplicativo instalado foi reduzido de 419 MB para 12 MB.

### Painéis redimensionáveis

Adicionado recurso de painéis redimensionáveis que permite dividir a visualização do navegador ao meio e trabalhar com 2 diretórios lado a lado.

### Recursos iniciais

Navegação básica de arquivos com listagem de diretórios, gerenciamento de janela com controles de minimizar, maximizar e fechar, e uma estrutura inicial da página de configurações.
