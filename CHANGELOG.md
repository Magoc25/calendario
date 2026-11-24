# Changelog — Rumo

Todas as mudanças notáveis neste projeto estão documentadas aqui.  
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/).

---

## [2.16.0] — Novembro 2026

### 🐛 A ordem que você arrasta agora vale em todos os aparelhos

Arrastar itens dentro de uma lista (aba **Listas**) ou cards na aba **Notas** mudava a ordem só no aparelho onde você arrastou; no outro, a ordem antiga ficava para sempre. Agora a ordem nova chega aos outros aparelhos na sincronização seguinte.

- Um item ou uma nota criados no outro aparelho entram no lugar de sempre — item no fim da lista, nota no topo — sem desfazer o seu arraste.
- Na primeira sincronização depois de atualizar, aparelhos que estavam com ordens diferentes passam a mostrar a mesma ordem: um deles pode mudar a ordem uma vez.
- Enquanto um aparelho estiver na versão anterior, o que for arrastado **nele** continua só nele. Atualize os dois.

### 🔧 Interno

- Carimbo de ordem por coleção (guia r135b), gravado só quando a ordem dos itens que já existiam muda — arrastar; acrescentar ou remover não. Na fusão vale a ordem de carimbo mais novo; empate decide de forma igual nos dois aparelhos. Listas: o carimbo vai dentro de cada lista; notas: dentro da coluna `standalone_notes`, num campo que a versão anterior ignora.
- Smoke 267 → 277 ✓ · 0 ✗; contra a v2.15.2: 8 ✗. Campanha de mutação: 9 de 9 confirmadas.

> ℹ️ **Nada a fazer no banco de dados** além do `app_config.version` de sempre — nenhuma coluna nova.

## [2.15.2] — Novembro 2026

### 🐛 Corrigido

- **Atalhos do app instalado sem internet.** Os atalhos que aparecem ao pressionar o ícone do app (**Novo evento** e **Hoje**) mostravam só "Offline" quando o aparelho estava sem conexão. Agora abrem o app normalmente, como a abertura comum.
- **Uma falha passageira do site não fica mais presa no app.** Se o site respondesse com erro logo depois de uma atualização, essa página de erro podia ser guardada no lugar do app e aparecer em toda abertura sem internet, até a atualização seguinte. Agora só uma resposta boa é guardada.

### 🔧 Melhorado

- **README: o que fazer quando o Supabase avisa que o banco passou do limite (500 MB no plano gratuito).** O calendário guarda uma linha só (menos de 1 MB); o estouro vem de agendamento (`pg_cron`) criado à parte, que guarda o registro de cada execução para sempre — mesmo falhando. Dois blocos de SQL: ver os agendamentos; remover o que não se usa e apagar o histórico acumulado. Nada do calendário é tocado.

### 🔧 Interno

- Smoke 263 → 267 ✓ · 0 ✗: o `sw.js` de verdade roda num `vm` do Node com cache e rede falsos — resposta de erro não entra no cache, a resposta boa é guardada uma vez só (sem a parte `?…` do endereço) e, offline, os dois atalhos e a abertura normal saem do cache. Contra o `sw.js` da v2.15.1: 3 ✗. Campanha de mutação: 3 de 3 confirmadas.
- A suíte inteira passa com o relógio adiantado para 2027 e 2029 (nenhum teste depende da data de hoje).

> ℹ️ **Nada a fazer no banco de dados** além do `app_config.version` de sempre.

## [2.15.1] — Outubro 2026

### 🔧 Meridiano: só Claro e Escuro

O modo **Automático** saiu do Meridiano, no computador e no celular: em **Tema & Design** ficam **Claro** e **Escuro**. O Automático acompanhava o modo do celular ou do computador — e, num aparelho no modo escuro, parecia igual ao Escuro.

- Quem estava no Automático continua vendo o app como antes: ele fica no modo que o aparelho mostrava na hora da atualização, e a escolha é gravada. Daí em diante o modo só muda quando você troca.
- Quem liga o Meridiano pela primeira vez começa no modo do aparelho naquele momento — e também só muda quando você troca.
- O convite do Meridiano passa a dizer "Claro ou escuro, com navegação nova".

### 🔧 Interno

- Smoke 261 → 263 ✓ · 0 ✗: o Automático antigo e a falta de escolha viram o modo do aparelho, gravado; no Classic nada de modo é gravado, e ao ligar o Meridiano o modo vem do aparelho. Campanha de mutação: 5 de 5 confirmadas.
- Conferido no Chrome: Automático com aparelho escuro → Escuro gravado; com aparelho claro → Claro; com Escuro gravado, o aparelho clareando com o app aberto não muda mais o app.

> ℹ️ **Nada a fazer no banco de dados** além do `app_config.version` de sempre.

## [2.15.0] — Outubro 2026

### 🆕 Meridiano para todos

O design **Meridiano** deixou de ser teste. Depois de atualizar, quem não está nele vê, uma vez por aparelho, um convite: **Experimentar** liga o novo design na hora; **Agora não** fecha e não volta. Nos dois casos o Meridiano fica em **Tema & Design**, ao lado de Classic, Lumina e Crystal — e é lá que se volta ao design de antes.

- Basta clicar em **Atualizar** no aviso de atualização. Saem o gesto escondido da v2.14.1 (5 toques na versão do rodapé) e o endereço especial `?design=meridiano`.
- O convite não aparece junto das boas-vindas: quem abre o app pela primeira vez o vê na abertura seguinte.

### 🔧 Melhorado

- **Celular com o Meridiano:** na folha **Mais**, o item que abre a janela de tema, design e modo (Claro, Escuro, Automático) se chamava **Aparência** — nome diferente do botão do Classic, do computador e do título da própria janela — e ficava na 3ª linha. Agora se chama **Tema & Design** e abre a 2ª linha, ao lado de Alertas e Sincronizar.
- **Computador com o Meridiano:** o botão de Tema & Design, que no Meridiano é só um ícone, mostra o nome ao passar o mouse.

### ♿ Acessibilidade

- O convite é uma janela com nome para leitores de tela. O foco começa em Experimentar, `Tab` fica entre os dois botões, `Esc` vale como Agora não, e ao fechar o foco volta para onde estava.
- O texto do botão Experimentar é branco ou escuro, conforme a cor do tema: com branco fixo, o Ardósia dava 2,1:1 e o Marfim 3,3:1. Medido nos 5 temas, no Classic, no Lumina e no Crystal: o botão fica entre 4,8:1 e 8,5:1 e os textos entre 11:1 e 16:1.
- **Declaração de Acessibilidade v1.3** — a revisão que ela previa para quando o Meridiano deixasse de ser teste. A página de apresentação acompanha.

### 🔧 Interno

- Smoke 256 → 261 ✓ · 0 ✗: saem os testes do gesto e do `?design=meridiano`; entram os do convite (aparece para quem atualizou; Experimentar; Agora não sem voltar; teclado; nada na primeira visita nem para quem já usa o Meridiano) e o do nome na folha Mais. Campanha de mutação: 9 de 9 confirmadas.
- Atualização testada de ponta a ponta com Service Worker de verdade: aparelho na v2.14.1, no Classic → aviso "Atualização baixada" → Atualizar → v2.15.0 com o convite na tela e a opção em Tema & Design.

> ℹ️ **Nada a fazer no banco de dados** além do `app_config.version` de sempre.

## [2.14.1] — Outubro 2026

### 🆕 Meridiano também no app instalado

O design Meridiano, em teste, só ligava abrindo o app com `?design=meridiano` no fim do endereço — e o app instalado, no computador e no celular, não tem barra de endereço. Agora dá para ligar de dentro do app: na vista **Mês** ou **Semana**, toque **5 vezes seguidas** na versão, no rodapé (*© MGC · v2.14.1*). A opção **Meridiano** aparece em **Tema & Design** e fica disponível neste aparelho; para voltar, escolha **Classic** no mesmo lugar.

- Quem já tinha ligado o Meridiano pelo endereço também continua vendo a opção depois de voltar ao Classic — antes ela sumia na abertura seguinte.

### 🔧 Interno

- Verificação nova: 4 toques não liberam, o 5º libera e grava, e a próxima abertura já vem com a opção, sem ligar o design sozinho. Conferida plantando o defeito de propósito (4 de 4 pegos).

> ℹ️ **Nada a fazer no banco de dados.**

## [2.14.0] — Outubro 2026

### 🆕 Novo design Meridiano, em teste — claro, escuro ou automático

Um quarto design, ao lado de Classic, Lumina e Crystal, pensado para uso diário: interface neutra, em que a cor fica com os seus eventos. Tem **modo claro, escuro ou automático** (segue o sistema e muda a cor da barra de status do celular). Enquanto está em teste, ele aparece só para quem abre o app com `?design=meridiano` no fim do endereço; depois disso fica guardado no aparelho, e dá para voltar ao Classic em **Tema & Design**. Os 5 temas continuam: no Meridiano, o tema escolhido vira a cor de destaque.

- **Navegação nova.** No computador, uma barra lateral com Novo evento, as abas, o mês e os calendários. No celular, cinco abas — **Hoje · Agenda · Listas · Notas · Mais** — e o **"+" flutuante** para novo evento; Rotinas, Estatísticas, Calendários, Alertas, Sincronizar e Aparência ficam no "Mais".
- **Leitura.** O título dos eventos fica sempre em cor neutra; a cor do evento vira ponto, barra e fundo suave. Contraste medido de **10:1 a 18:1** nos títulos e de **6:1 a 9:1** nos horários, nos dois modos e com qualquer cor de destaque — no Classic, o texto dos eventos chega a 1,3:1 nos temas escuros. Horários alinhados, linha do "agora" na Semana.
- **Mais agenda na tela do celular.** O topo virou uma linha só, o evento rápido fica logo acima das abas, onde o polegar alcança, e o aviso de sincronização ocupa uma linha. A área fixa cai de 303 px para 209 px (cerca de 164 px sem o aviso).
- **Ícones de traço** no lugar dos emojis da interface e **fonte Inter embutida**, que funciona sem internet. O emoji que você escolhe para uma categoria continua aparecendo nos detalhes do evento.
- **Formulário de evento** com datas e horas em duas colunas — o campo "Fim" deixa de sair cortado.
- **PDF e impressão sempre claros**, mesmo com o modo escuro ligado.
- Acessibilidade própria do design: foco do teclado visível em todos os controles, preferência "reduzir movimento" respeitada, nenhum botão do celular abaixo de 24 px e campos com 16 px (o iPhone não dá zoom ao tocar).

### 📊 Estatísticas — rotinas e tarefas do período

A janela de Estatísticas (Mês ou Semana) passa a mostrar quantos check-ins de rotina e quantas tarefas do dia foram feitos no período, com a porcentagem. As rotinas contam só até hoje — dia que ainda não chegou não pode ter check-in —, com a mesma regra da aba Rotinas.

### 🗑️ Aba Revisão removida

A revisão diária (humor, "o que foi bem", "o que melhorar") saiu do app, em todos os designs: na prática, ela virava uma obrigação difícil de manter. Saem a aba do topo, o item da barra de baixo do celular e a tela.

- **Os seus dados ficam.** As revisões já feitas continuam guardadas no aparelho, na nuvem e no backup; nada é apagado, e um aparelho que ainda não atualizou continua sincronizando normalmente.
- As medidas do dia que ela mostrava foram para as Estatísticas (item acima).

### 🐛 Correção — caixas cortadas na aba Hoje do celular

Com um compromisso de título longo, os painéis da aba Hoje ficavam mais largos que a tela e o excesso era cortado na direita — o título do dia, o Top 3, os compromissos e as tarefas. Agora as colunas acompanham a largura da tela e o título longo termina em reticências. Conferido em telas de 360 a 430 px, nos dois designs.

### ♿ Acessibilidade, em todos os designs

- As **17 janelas** (modais e folhas) passam a se anunciar como diálogo para leitores de tela, com nome.
- **86 botões e controles** que só tinham ícone ou símbolo ganharam nome — antes o leitor de tela lia "✕", "sino", "›".
- Os **rótulos do formulário de evento** ficam ligados aos campos: tocar no rótulo leva ao campo.
- Nada disso muda a aparência do Classic, do Lumina ou do Crystal.

### 📄 Documentação

- **Declaração de Acessibilidade v1.2**, com o que esta versão corrigiu e o contraste medido de novo, texto por texto. A página de apresentação acompanha.
- Já no ar desde 03/10: a declaração v1.1 (itens medidos no lugar de afirmações), o aviso de privacidade e o inventário de dados com os e-mails e grupos de participantes, e o README com a instalação no Mac pelo Safari.

### 🔧 Interno

- **21 verificações novas** — entre elas: nenhum controle que o Classic mostra numa janela pode sumir no Meridiano, toda janela é diálogo com nome, nenhum botão só com ícone fica sem nome, a Revisão sai da tela e os dados continuam gravando, e a grade da aba Hoje encolhe com a tela. Todas foram conferidas plantando o defeito de propósito (42 de 42 pegos).
- O teste de troca de abas nunca trocava de aba — chamava uma função que não existe e passava de graça. Agora clica nos botões e confere a aba aberta.
- Os designs Classic, Lumina e Crystal foram comparados pixel a pixel com a versão anterior (sem a aba Revisão): 22 telas e 11 janelas idênticas; a 12ª é a de Estatísticas, que ganhou a seção nova.

> ℹ️ **Nada a fazer no banco de dados.** Nenhum dado nem sincronização mudou.

---

## [2.13.3] — Outubro 2026

### 🔒 Segurança — texto de evento passa a aparecer sempre como texto

Em seis pontos do app, o texto de um evento era colocado na tela como **código da página**, e não como texto. Um evento vindo de fora — um convite do Google Agenda ou um arquivo `.ics` importado — com local, categoria ou título preparados de propósito podia executar código dentro do app quando você abria o dia no celular, olhava as Estatísticas ou arrastava o evento para o Top 3. Como o Top 3 sincroniza, o efeito podia se repetir nos seus outros aparelhos.

Agora esse texto aparece sempre como texto, nos seis pontos:

- **Lista do dia no celular:** o local e a categoria do evento.
- **Top 3 do dia:** o título do evento arrastado para lá.
- **Estatísticas:** o nome da categoria nos dois gráficos.
- **Painel do dia e formulário do evento:** as tags.

Nada muda para quem usa o app normalmente: o que você escreve continua aparecendo igual, inclusive com símbolos como `&` ou `<`.

> ℹ️ **Nada a fazer**, nem no banco de dados: basta o app atualizar.

### 🔧 Interno

- **Cinco verificações novas** colocam um texto com marcação em cada um desses pontos e reprovam se ele virar elemento da página; cada uma também exige que o texto apareça escrito na tela, para não passar de graça. Todas foram conferidas desfazendo a correção, ponto a ponto (7 de 7).

---

## [2.13.2] — Agosto 2026

### 🐛 Correção — o check das rotinas se desmarcava sozinho na aba Hoje

Em **Hoje → Rotinas de hoje**, marcar uma rotina como feita só funcionava na **primeira** rotina marcada em cada dia. Todas as outras voltavam a desmarcar sozinhas cerca de um segundo e meio depois — e a primeira, uma vez marcada, também não desmarcava mais.

A causa estava na sincronização. Antes de enviar para a nuvem, o app junta o que já está lá para não apagar o que outro aparelho criou — só que, no caso dos check-ins de rotina, esse "juntar" era na verdade um **substituir**: a lista do dia guardada na nuvem, mais antiga, apagava o check recém-marcado, e em seguida era ela que voltava a ser enviada. A lista do dia **congelava** no primeiro check e nunca mais crescia.

- **Cada rotina do dia passou a ser decidida separadamente**, em vez da lista inteira de uma vez. Marcar, desmarcar e marcar de novo funcionam em qualquer ordem, e dois aparelhos podem marcar rotinas diferentes no mesmo dia sem que um apague o do outro.
- **Os números do painel de Rotinas voltam ao lugar.** Sequência, melhor sequência, porcentagem e mapa de calor leem esses mesmos check-ins: como cada dia congelava no primeiro, tudo vinha subcontado. Os dias já passados mantêm o que ficou registrado; daqui em diante a contagem é fiel.
- **Restaurar um backup** passa a prevalecer sobre a nuvem também nos check-ins de rotina — antes a sincronização seguinte podia desfazer parte do que tinha acabado de ser restaurado.

> ℹ️ **Nada a fazer no banco de dados.** O controle novo viaja na coluna de sincronização que já existe desde a v2.13.1. A correção vale mesmo se você nunca criou essa coluna. Aparelhos ainda na v2.13.1 continuam funcionando normalmente: enquanto um deles não atualizar, nenhum check se perde, mas o *desmarcar* feito nele pode não chegar ao outro. Atualize os dois para o comportamento completo.

### 🔧 Interno

- **As verificações automáticas passaram a rodar no GitHub a cada envio.** Elas existiam e estavam no repositório, mas nenhuma rotina do GitHub as executava — só passavam quando rodadas à mão, então uma quebra podia chegar ao ar sem nada acusar. Seis verificações novas cobrem exatamente o check de rotina descrito acima.

---

## [2.13.1] — Agosto 2026

### 🐛 Correção urgente — tela em branco em aparelho que ainda não tinha atualizado

A v2.13.0 passou a publicar sete tipos de dado num formato novo **dentro da própria coluna** da nuvem. A versão anterior, ao receber, copiava o conteúdo para o armazenamento do aparelho **sem conferir o formato** — e na abertura seguinte encontrava um formato que não sabia ler. O app abria com a **aba Hoje em branco**, e atualizar sozinho não resolvia, porque o problema já estava gravado no aparelho.

- **O app agora se cura sozinho.** Ao abrir, ele reconhece o dado gravado no formato errado, desfaz e regrava limpo — **sem perder nada**. Basta abrir o app atualizado; não é preciso apagar dados nem reinstalar.
- **A causa foi removida.** As colunas voltaram a viajar exatamente no formato que a versão anterior espera; o controle de sincronização mudou-se para uma coluna separada, que versões antigas nunca leem. Nenhum aparelho volta a ser afetado, mesmo que demore para atualizar.
- Proteção extra: qualquer conteúdo inesperado no armazenamento local passa a cair no valor padrão em vez de interromper a abertura do app.

> 🔧 **Migração (opcional, para quem usa sincronização):** rode uma vez no SQL Editor do seu Supabase —
> `alter table cal_sync add column if not exists sync_meta text;`
> Sem ela nada quebra: o app detecta a coluna ausente e reenvia sem ela; o controle de sincronização fica só no aparelho até a coluna existir.

---

## [2.13.0] — Agosto 2026

### 🐛 Sincronização entre aparelhos: sete tipos de dado saíram do "quem salva por último apaga"

Categorias, rotinas, tarefas rápidas, calendários, cores de categoria, Top 3 e revisões viajavam para a nuvem por **substituição**: o aparelho que salvasse por último apagava o que o outro tinha criado, e o item sumia dos dois. Eventos, notas e listas já eram protegidos desde a v2.6.1; estes sete ficaram para trás.

Agora cada um deles **se une** em vez de se substituir: o que existe num aparelho e não no outro é somado, e uma exclusão feita num aparelho continua propagando de verdade para o outro — em vez de "voltar sozinha" na sincronização seguinte.

- **O envio à nuvem também foi corrigido.** Ele juntava só parte dos dados antes de enviar: os **modelos de lista** e os **grupos de participantes** tinham sido protegidos na chegada (v2.10.3) e continuavam sendo sobrescritos na saída. Enviar e receber passaram a usar o mesmo caminho, então nenhum tipo de dado pode ficar de fora de novo.
- **Importar um backup** agora marca as revisões como recém-restauradas — antes, a sincronização seguinte podia desfazer parte do que acabara de ser importado.

> ⚠️ Correção de sincronização só vale com **todos os aparelhos atualizados**. Abra o app em cada um e confirme `v2.13.0` no rodapé antes de voltar a editar.

### 🔧 Melhorado

- **Versão do app com uma fonte só.** O número exibido no rodapé passou a ser escrito a partir da versão embutida no código, em vez de existir copiado em três lugares. Menos um ponto para mostrar versão antiga quando algo falha.
- **Proteção contra pausa do banco.** A verificação diária automática passou a alcançar também o banco que guarda a sua agenda — antes cuidava só do banco de avaliações compartilhado.

### 📄 Documentação

- **O README parou de recomendar o agendamento (`pg_cron`) para evitar a suspensão do Supabase.** Foi medido e **não funciona**: o agendamento roda dentro do banco, e o Supabase conta acesso ao serviço. No lugar entra o que de fato acontece e como usar o **Restore project**, que resolve em minutos sem apagar nada.
- **O SQL de criação da tabela ganhou as colunas `list_templates` e `participant_groups`**, que faltavam — quem seguisse o passo a passo criaria uma tabela sem elas.

---

## [2.12.0] — Julho 2026

### 📐 Densidade (Compacto / Normal / Grande) agora vale no app inteiro

Auditoria da aba **Tema & Design** revelou que a densidade não alcançava várias partes do app — o ajuste era aplicado em silêncio só em algumas telas. Agora alcança todas:

- **Sheet do dia no celular** — era a maior falha: a principal forma de ver os eventos de um dia no mobile ignorava a densidade por completo, porque usa componentes próprios.
- **Aba Listas inteira** — cartões, itens e campo de adicionar. A aba nasceu depois do sistema de densidade e nunca tinha sido incluída.
- **Modais e formulários** — título, rótulos, campos de texto e espaçamento. Importa principalmente para quem escolhe **Grande** por acessibilidade: era justamente onde se digita.
- **Completados no celular** os componentes que tinham ajuste no computador mas ficavam travados no tamanho fixo do mobile: Top 3, tarefas do dia, rotinas da Hoje, barras do painel de rotinas e cards da Revisão.

> No celular, os campos de texto **não** diminuem abaixo do tamanho mínimo mesmo no modo Compacto — abaixo dele o iPhone dá zoom sozinho ao tocar no campo. O modo Compacto reduz espaçamento e rótulos.

### 🐛 Ajustes
- Trocar a densidade não pode mais afetar outras configurações visuais (a troca de classe era feita por substituição de texto, frágil a nomes parecidos).

---

## [2.11.1] — Julho 2026

### 🐛 O campo "Alerta antecipado" mostrava a opção errada ao reabrir o evento

Escolher **"Sem alerta"**, salvar e reabrir o evento mostrava **"15 min antes"**. O alerta de fato não disparava — era só o campo exibindo o valor errado, o que dava a impressão de que a escolha não tinha sido salva.

A causa: o app não distinguia "o usuário escolheu não ter alerta" de "este evento nunca teve o campo" e, nos dois casos, exibia o padrão (que ainda era o antigo de 15 min). Agora **"Sem alerta" reaparece como "Sem alerta"**, e só eventos antigos — ou importados do Google sem lembrete próprio — assumem o padrão de 10 minutos.

---

## [2.11.0] — Julho 2026

### ⏰ O alerta que você escolhe no app agora vale no Google Agenda

Antes, o **Alerta antecipado** do evento só valia dentro do app: no Google Agenda o aviso saía sempre no horário padrão do seu calendário. Escolher "20 minutos antes" e ser avisado aos 10 era o resultado.

Agora o app define o lembrete **do próprio evento** no Google — 20 minutos no app, 20 minutos no Google. E **"Sem alerta" passa a significar sem lembrete também no Google**, em vez de herdar o padrão do calendário.

O caminho de volta também funciona: evento criado no Google **com lembrete próprio** chega ao app já com esse tempo. Evento que usa o padrão do calendário não mexe no alerta que você tinha definido aqui.

> ℹ️ **Vale para você, não para os convidados.** No Google, lembrete é por pessoa: cada convidado é avisado conforme o padrão da agenda **dele**. Isso é do Google e não tem como o app contornar.
>
> Os eventos **já sincronizados** só passam a usar o lembrete novo quando forem editados — o app só reenvia ao Google o que mudou.

---

## [2.10.3] — Julho 2026

### 🛡️ Modelos de lista protegidos contra sumiço

Os **modelos de lista** usavam a mesma proteção frágil que fez os grupos de participantes desaparecerem na v2.10.0: cada aparelho publicava a lista inteira e a última publicação vencia — um aparelho sem modelos podia apagar os do outro.

O problema ainda não tinha aparecido (normalmente você cria modelos num aparelho só), mas a falha estava armada. Agora os modelos usam a mesma proteção dos eventos, listas, notas e grupos: **união por item**, com registro de exclusão. Ausência não apaga; só uma exclusão explícita apaga, e o **Desfazer** devolve o modelo sem risco de ele ser reapagado por outro aparelho.

Modelos criados em versões anteriores continuam sendo lidos normalmente.

---

## [2.10.2] — Julho 2026

### 🔇 O cancelamento agora também respeita "Avisar convidados por e-mail"

Com a caixa **desmarcada**, criar e editar o evento já eram silenciosos — mas **excluir** ainda mandava e-mail de cancelamento para todo mundo. Agora não manda mais: a sua escolha vale do começo ao fim do evento.

Com a caixa **marcada** (padrão), nada muda — o convidado continua sendo avisado do cancelamento, que é o comportamento esperado de um convite.

---

## [2.10.1] — Julho 2026

### 🐛 Correção — grupos de participantes sumiam

Um grupo salvo podia **desaparecer** logo depois, sem você ter excluído nada — bastava o app sincronizar.

**A causa:** cada aparelho publicava a **lista inteira** de grupos, e a última publicação vencia. Um aparelho que ainda não tinha recebido os grupos publicava uma lista **vazia**, e ela apagava os grupos do outro. Como salvar ou apagar qualquer evento dispara uma sincronização, isso acontecia em segundos.

Agora os grupos usam a mesma proteção dos eventos, listas e notas: **união por item**, com registro de exclusão. Ausência não apaga mais nada — só uma exclusão explícita apaga, e apenas se for mais recente que a última edição do grupo. Grupos criados na v2.10.0 continuam sendo lidos normalmente.

> Se algum grupo sumiu, ele não é recuperável — recrie-o após atualizar todos os aparelhos.

---

## [2.10.0] — Julho 2026

### 👥 Grupos de participantes
- Salve os participantes de um evento como **grupo nomeado** ("Turma A", "Reunião CPA") e reutilize com **um clique** — os e-mails entram de uma vez no próximo evento.
- Gerenciador no próprio formulário (⚙️ Gerenciar, ao lado de Grupos): renomear, excluir e regravar. Salvar com um nome já existente **atualiza** o grupo, não duplica.
- O grupo é um **atalho, não um vínculo**: editar o grupo depois **não** altera eventos já criados — a lista de convidados de um convite já enviado fica congelada no Google, e um vínculo vivo criaria diferença silenciosa entre o app e a agenda.
- Os grupos **sincronizam** entre seus aparelhos e entram no backup JSON.
- ⚠️ Os e-mails de terceiros que você guarda são de **sua responsabilidade** — veja o [Aviso de Privacidade](./PRIVACY.md).

### ⏰ Ajuste
- O **alerta antecipado** de um evento novo passa a vir com **10 minutos** por padrão (era 15).

> 💡 **Opcional:** para os grupos sincronizarem, rode no seu Supabase:
> `alter table cal_sync add column if not exists participant_groups text;`
> Sem isso eles continuam funcionando, mas ficam só neste aparelho.

---

## [2.9.1] — Julho 2026

### 🐛 Correção — evento voltava para o dia antigo depois de sincronizar com o Google

Mover um evento (arrastando ou editando) e sincronizar podia **desfazer a mudança**: o evento voltava para o dia/horário anterior, e a versão antiga ainda era reenviada ao Google como se fosse a sua edição.

**A causa:** ao sincronizar, o app comparava apenas *"o evento mudou no Google desde a última vez que olhei?"* — sem levar em conta **quando você editou**. Qualquer alteração do lado do Google, mesmo mais antiga que a sua, descartava a edição que ainda não tinha sido enviada.

**Por que apareceu agora:** ao criar uma reunião do Meet, o Google atualiza o evento logo depois de responder ao app (a sala fica pronta em seguida). Isso bastava para o app achar que "o Google é mais novo" e desfazer a sua mudança. O defeito é anterior; a reunião do Meet apenas o tornou frequente.

Agora o Google só substitui o evento local quando a alteração **dele** for mais recente que a sua edição pendente — e, quando a sua é mais recente, ela é enviada ao Google na mesma sincronização.

---

## [2.9.0] — Julho 2026

Agora dá para marcar uma **reunião do Google Meet** direto no evento — e decidir se os convidados são avisados por e-mail. 🎥

### 🎥 Reunião do Google Meet no próprio app
- Nova opção **"Criar reunião do Google Meet"** no formulário do evento. Ao sincronizar, o Google cria a sala e o **link vai junto no convite** dos participantes.
- O link aparece no evento assim que a sala fica pronta (às vezes só na sincronização seguinte — é o Google terminando de criar).
- Evento que **já tem** sala mostra a opção marcada e travada: pedir de novo não cria uma segunda sala nem troca o link que os convidados receberam.
- Não é preciso reautorizar o Google — a permissão que o app já tinha cobre isto.

### ✉️ Aviso por e-mail agora é opcional
- Nova caixa **"Avisar convidados por e-mail"**, ligada por padrão. Antes, **toda** alteração num evento com participantes disparava e-mail para todos.
- Desmarcada, o evento entra na agenda do convidado **sem e-mail**. ⚠️ Nesse modo a entrega depende da configuração da conta Google **dele** ("Adicionar convites à minha agenda"): quem usa *"só quando eu responder"*, ou não tem conta Google, **não fica sabendo**. O próprio campo avisa disso.
- Eventos criados antes desta versão continuam avisando — o silêncio nunca é acidental.

### 📄 Documentação
- **Aviso de Privacidade** e **Termos**: os e-mails de terceiros guardados no app são **responsabilidade do usuário** (é ele quem coleta, responde pela base legal e informa os titulares; o desenvolvedor não recebe cópia); a sala do Meet é criada e hospedada **pelo Google**, na conta do usuário; e a configuração do convidado que afeta a entrega silenciosa está documentada.

---

## [2.8.2] — Julho 2026

### 🐛 Correção — evento duplicado quando você usa **dois aparelhos**

Lançar o evento num aparelho e sincronizar com o Google **no outro** duplicava o evento. Era o caso real: eventos criados no PC, sincronização feita pelo celular.

**A causa:** o identificador do evento no Google é um **vínculo**, não um conteúdo editável — mas ele era tratado como conteúdo qualquer na hora de mesclar os dados entre aparelhos. Como *ganhar* esse vínculo não conta como "alteração" (quem o cria é a sincronização, que não carimba data de edição), a cópia do aparelho que ainda **não** tinha sincronizado podia vencer a mesclagem e **apagar** o vínculo do aparelho que já tinha. Sem vínculo, a sincronização seguinte enviava o evento como se fosse novo — e o Google criava um segundo.

Agora o vínculo (e também o link do Meet e a informação de quem organizou) é **absorvido de quem o tiver**, independentemente de qual cópia vence no conteúdo. O conteúdo continua seguindo a edição mais recente, como antes.

> Se você já tem duplicatas no Google Agenda, elas não somem sozinhas — apague as cópias por lá.

---

## [2.8.1] — Julho 2026

### 🐛 Correção crítica — evento duplicado ao editar (sincronização com o Google)

Editar um evento (horário, dia, ou arrastando no calendário) podia **criar um segundo evento no Google Agenda em vez de atualizar o existente**, deixando o antigo para trás. Com participantes, cada duplicata ainda disparava convite por e-mail.

**A causa:** ao enviar um evento, o app guardava o identificador devolvido pelo Google numa referência que a sincronização com a nuvem podia substituir no meio do caminho — a gravação se perdia. O evento passava a existir no Google **sem o app saber**: na sincronização seguinte ele era importado como evento novo *e* reenviado como se nunca tivesse ido. Um virava dois. O mesmo defeito deixava eventos presos em "pendente", reenviados a cada sincronização.

**Não era novidade da v2.8.0** — o defeito é antigo; a v2.8.0 apenas o tornou audível, porque passou a notificar convidados. Só aparecia com a sincronização em nuvem ligada.

> ⚠️ **Duplicatas já criadas não somem sozinhas.** Vale revisar o Google Agenda em busca de eventos repetidos e apagar as cópias indesejadas por lá.

---

## [2.8.0] — Julho 2026

Agora um evento pode ter **participantes**: você digita os e-mails e cada pessoa recebe o convite na agenda do Google dela — e é alertada por ela. 👥

### 👥 Participantes no evento (alerta em grupo via Google Agenda)
- Novo campo **Participantes (e-mail)** no formulário de evento: chips com Enter, validação de e-mail, ✕ para remover e aviso acima de 20 convidados. Aceita **lista colada** de uma vez (vírgula, ponto-e-vírgula ou espaço) e devolve ao campo só o pedaço que não era e-mail.
- Ao sincronizar, cada participante entra como **convidado no Google Agenda** e recebe o convite; o alerta dispara pelo **lembrete da agenda dele**. Sem servidor novo, sem migração no Supabase e **sem precisar reautorizar o Google**.
- Mudou o horário? O convidado recebe a **atualização**. Cancelou? Recebe o **cancelamento**.
- O **painel do dia** mostra a linha **👥 participantes** (os 3 primeiros + contagem) e, em evento de convite, **👤 convite de _fulano_**.

### 🔒 Privacidade
- Convidados **não veem o e-mail uns dos outros** e **não podem convidar terceiros**.
- De um evento organizado por **outra pessoa**, o app guarda **só quem organizou** — nunca a lista de convidados. Um convite institucional real trazia **160 e-mails de terceiros** para dentro do app e, com a nuvem ligada, para o backup e a sincronização. Quem já tiver essa lista gravada é limpo automaticamente na próxima sincronização.

### 🐛 Correções
- **Evento em que você é convidado não é mais reenviado ao Google** (o Google recusava com erro): o envio passou a respeitar quem é o dono do evento, e a marca de "sou convidado" agora sobrevive a uma edição local.
- A sincronização passou a preencher convidados e organizador **também em eventos que já existiam** no app — antes, campo novo só chegava quando a versão do Google era mais recente (mesma falha que o link do Meet já teve).

---

## [2.7.0] — Julho 2026

O app tem um novo nome: **Rumo** 🧭 — mesma agenda, novo rumo.

### 🎨 Identidade
- **Novo nome "Rumo"** (antes "Calendário MGC") — aparece no título da aba/janela, no nome do app instalado (barra de tarefas / tela inicial) e nos textos internos. **Nada muda no uso**: o endereço, seus dados, a sincronização e as integrações continuam exatamente os mesmos.
- **Novo ícone** — calendário com bússola, na mesma paleta azul do app.
- 💡 **Para o atalho já instalado trocar de nome e ícone:** aplique esta atualização (banner "Atualizar"), depois desinstale e reinstale o app (menu do navegador → Instalar). Ao desinstalar, **não marque "limpar também os dados"** — isso apagaria os dados locais salvos no navegador.

---

## [2.6.3] — Julho 2026

### 🐛 Corrigido — banner de atualização voltando a cada abertura do app (Safari/macOS)
- O Safari pode "ressuscitar" um Service Worker em espera a **cada abertura fria** do app — muitas vezes **idêntico** ao que já está rodando (ou uma cópia antiga do cache). O app tratava "existe worker esperando" como "existe atualização" e mostrava o banner de novo, mesmo com tudo em dia. Agora a página faz um **handshake de versão** com os dois workers antes de avisar: cópia idêntica é ativada em silêncio (sem banner e sem recarregar), cópia mais antiga é ignorada, e o banner só aparece quando a versão em espera é **realmente mais nova**.
- Este banner pode aparecer **uma última vez** ao receber esta atualização (o worker antigo ainda não sabe responder ao handshake) — clique em Atualizar e pronto.

### 🔧 Infra
- Smoke-test: 94 → 96 checagens.

---

## [2.6.2] — Julho 2026

### 🐛 Corrigido — banner "Atualização baixada" persistente no Safari/macOS
- **Botão Atualizar confiável no Safari** — o clique lia o estado do Service Worker **depois** de um re-check que podia renová-lo, caindo num recarregamento cru que servia a página antiga (e o banner voltava). Agora aplica direto o SW que está esperando; e como o Safari nem sempre dispara o `controllerchange`, a página também escuta a ativação do próprio worker para recarregar uma única vez.
- **O ✕ agora silencia o aviso por 24 horas** — antes ele só escondia até o próximo carregamento, então o banner "voltava sempre". A atualização continua sendo aplicada sozinha quando todas as janelas do app são fechadas.

### 🔧 Infra
- Smoke-test: 91 → 94 checagens (banner de update coberto).

---

## [2.6.1] — Julho 2026

Release de proteção do sync — elimina o vetor de perda de notas/configurações quando um dispositivo desatualizado (ou aberto há muito tempo) sobrescrevia na nuvem o que outro dispositivo tinha acabado de criar (ocorrido real: Safari/macOS com versão antiga em cache apagou nota e configurações feitas no Windows).

### 🛡️ Sync — merge em vez de sobrescrever
- **Notas da aba Notas** agora sincronizam por **merge por id + tombstones** (mesmo padrão das Listas e dos eventos): nenhum dispositivo apaga a nota que outro criou; conflito na mesma nota vence a edição mais recente; exclusão propaga sem "ressuscitar" a nota.
- **Notas por data/evento** sincronizam por **merge por chave com carimbo de edição** e tombstones — edição e exclusão propagam por chave, sem last-write-wins do bloco inteiro. Formato retrocompatível: dispositivo em versão antiga continua vendo as notas normalmente.
- **Todo envio à nuvem virou pull-merge-push** — antes de subir, o app baixa o estado da nuvem e mescla eventos, listas e notas; um dispositivo com dados velhos incorpora o que há de novo em vez de sobrescrever.
- **Sincronização ao voltar ao app** — trocar de aba/janela e voltar dispara um pull (no máx. 1×/min): mudanças feitas em outro dispositivo chegam sem precisar reabrir.

> 💡 **Dispositivo ainda em versão antiga?** Abra-o, aplique a atualização (banner "Atualizar") e **confira a versão no rodapé antes de editar dados** — versões ≤2.3.1 ainda podem sobrescrever a nuvem na primeira abertura (bug corrigido na 2.4.0).

### 🔧 Infra
- Smoke-test ampliado para 91 checagens (7 novas cobrindo os merges de notas).

---

## [2.6.0] — Julho 2026

Aba Listas turbinada: arquivar, limpar concluídos, modelos e — o destaque — fixar a lista inteira na aba Hoje.

### 🆕 Adicionado — aba Listas
- **Fixar a lista inteira na aba Hoje** (📌) — a lista aparece em ✅ Tarefas de hoje como uma linha recolhível: título + progresso (ex.: 3/8); expanda (▸) para ver e marcar os itens (o check vale nos dois sentidos — Hoje ↔ Listas). Fica fixada até você desafixar. O **check da própria lista** a conclui: ela aparece riscada/✓ na aba Listas e segue na Hoje como concluída até desafixar (ou reabra com ↩).
- **Arquivar lista** (🗄) — guarda uma lista sem excluí-la; sai dos grupos por mês e vai para a seção recolhível **🗄 Arquivadas**; desarquivar por 📤. Desfazer restaura.
- **Limpar concluídos** (🧹) — remove de uma vez os itens já marcados de uma lista (Desfazer restaura todos).
- **Enviar item para outra aba** — cada item da lista ganha **📌** (manda para ✅ Tarefas de hoje) e **📅** (abre o modal de novo evento já com o título). Não removem o item da lista.
- **Modelos de lista** (📋) — salve uma lista como modelo (guarda os itens) e crie novas listas a partir dele com um toque.

### ⚠️ Migração — quem sincroniza via Supabase (opcional)
Só para os **modelos de lista** sincronizarem entre dispositivos, rode no SQL Editor do Supabase **do calendário**:
```sql
alter table cal_sync add column if not exists list_templates text;
```
Sem rodar, tudo funciona — os modelos ficam apenas no aparelho (o resto do sync não é afetado). Fixar/concluir listas já sincroniza sem mexer no banco.

### 🔧 Infra
- Smoke-test ampliado para 84 checagens.

---

## [2.5.1] — Julho 2026

### 🐛 Corrigido
- **Versão exibida no rodapé** — depois de atualizar o app, o rodapé continuava mostrando a versão anterior por até 6 horas (era buscada do CHANGELOG e guardada num cache de 6h). Agora reflete **imediatamente** a versão do app que está rodando. Detectar que há uma versão nova disponível continua sendo feito pelo aviso de atualização.

> 💡 **Se o app ainda mostra uma versão antiga:** é o cache do app (PWA). Feche o Calendário **completamente** (todas as janelas/abas) e reabra — ao reabrir, a versão nova entra. No app instalado, encerre e abra de novo; se aparecer o aviso **"Atualização baixada — Atualizar"**, clique nele.

---

## [2.5.0] — Julho 2026

Aba Notas mais rica (inspirada no app Notas do Mac), aba Listas organizada por mês e correções de usabilidade do editor.

### 🆕 Adicionado — aba Notas
- **Checklist dentro da nota (☑)** — lista de tarefas com caixinhas clicáveis: marcar tacha o texto; Enter num item marcado cria o próximo desmarcado; ☑ de novo desfaz; ☰ converte checklist↔lista comum. O check é aplicado **na linha onde o cursor está**.
- **Estilos de título** — select "Estilo do parágrafo" (Texto / Título / Subtítulo) na toolbar; acompanha o bloco sob o cursor.
- **Tags #hashtag** — qualquer `#palavra` no título ou texto vira tag automaticamente; barra de chips na aba filtra por tag (a tag é o próprio texto, nada extra a gerenciar).
- **Busca global inclui as notas** — o 🔍 do header agora encontra notas avulsas (grupo 🗒 com preview); clicar abre a nota direto.
- **URLs clicáveis** — links soltos no texto viram clicáveis ao salvar (abrem em nova aba).
- **Tabela (⊞)** — 2×3 editável; Tab navega células (na última, cria linha); com o cursor numa célula aparece o botão **✎ Tabela** ao lado do ⊞, com o menu de operações: ＋/− linha e coluna, mover linha ↑/↓ e coluna ←/→, excluir a tabela.

### 🆕 Adicionado — aba Listas
- **Grupos por mês de criação** — as listas ficam em caixas recolhíveis ("Julho/2026"); clique para abrir; o app lembra quais meses você deixou abertos; o mês de uma lista nova já abre expandido.
- **Título + (data de criação)** em cada lista; dentro do mês, ordenadas por data (mais recente primeiro).
- **Busca 🔍** por título da lista ou texto dos itens (a busca expande os grupos).
- **Tags #hashtag** no título/itens com chips de filtro (igual à aba Notas).
- O arrastar para reordenar **listas** saiu (a ordem agora é por data); reordenar **itens** dentro da lista continua.

### 🐛 Corrigido — editor de notas (o "parece que não funciona")
- Toolbar da aba Notas ganha **estado ativo** nos botões (B/I/U/listas/alinhamento acendem).
- Formatação com o cursor **no meio de uma palavra** aplica à palavra inteira (estilo Word) — antes o clique "não fazia nada" visível ou agia no fim da nota.
- **Criar checklist/lista não "engole" mais a tabela** acima do cursor — converte só a linha atual; com o cursor dentro de uma tabela, a lista nasce logo abaixo dela.
- **Desfazer (Ctrl+Z) preservado** ao criar listas (comando nativo primeiro; o manual só entra quando o navegador falha — Safari).
- **Marca-texto no Safari** — fallback `backColor` (o `hiliteColor` não é suportado lá).
- **Esvaziar uma nota agora salva o vazio** — o conteúdo antigo não "volta" mais ao reabrir.

### 🔧 Infra
- Smoke-test ampliado para 65 checagens (editor, checklist, tabela, tags, buscas, aba Listas).

---

## [2.4.0] — Julho 2026

Release de confiabilidade: auditoria completa do código + correção de tudo o que foi encontrado.

### 🐛 Corrigido — sincronização (o mais importante)
- **Eventos não se sobrescrevem mais entre dispositivos** — o sync de eventos agora mescla por `id` com tombstones (mesmo padrão que salvou as Listas na 2.3.1): um aparelho com estado antigo não apaga mais o que o outro criou; exclusões propagam sem "ressuscitar" eventos.
- **Fim das exclusões indevidas no Google Calendar** — um evento ausente no payload da nuvem não entra mais na fila de exclusão do Google; só exclusão explícita feita em outro dispositivo.
- **Corrida na abertura do app** — um save feito enquanto o primeiro pull da nuvem ainda estava em voo não empurra mais estado velho por cima de dados mais novos; o sync do Google espera o primeiro pull do Supabase.
- **Dedup do Google Calendar** passou a considerar o horário — dois eventos legítimos com o mesmo título no mesmo dia (ex.: "Reunião" 9h e 15h) não se apagam mais silenciosamente.

### 🐛 Corrigido — Google Calendar
- **Links do Meet em eventos recorrentes** agora carregam (o link das instâncias propaga ao evento-base) e o pull é **paginado** (mais de 500 eventos não são mais cortados).
- Horários importados são convertidos ao **fuso do aparelho**; evento de dia inteiro de 1 dia não vira mais barra de 2 dias; editar no Google **não zera mais** categoria/cor/tags locais; a descrição não duplica mais "Categoria:/Tags:" a cada sincronização.

### 🐛 Corrigido — geral
- **Backup completo (v7)**: exporta e restaura também notas avulsas, calendários, categorias e checks de rotinas (antes o restore perdia esses dados em silêncio); o import agora persiste as notas e reagenda os alertas.
- **Atualização do app controlada**: a nova versão só é aplicada ao clicar **Atualizar** no banner (elimina o estado quebrado no meio da sessão — provável causa do travamento no Safari/macOS ao atualizar); o app checa atualização a cada hora.
- **Alertas**: alerta atrasado há mais de 12h não dispara mais ao acordar o app; o adiar (+30min/+1h) não se perde mais.
- **Segurança**: escape de HTML nos pontos que faltavam (nomes de calendário, títulos em vários painéis) e link do Meet só aceita `https://`.
- **Exportação .ics**: eventos de vários dias exportam a data final correta; títulos com vírgula/ponto-e-vírgula não quebram mais o arquivo.
- Evento com data final anterior à inicial não "some" mais (ajuste automático com aviso); categorias (nomes/ícones) sincronizam entre dispositivos; notas de evento excluído são limpas (Desfazer restaura); toast de edição correto; e outras correções menores.

### 🔧 Infra
- Smoke-test automatizado (`tests/smoke.cjs`, 35 checagens) rodado antes de cada mudança.
- Deploy do site via GitHub Actions (sem o build legado do Jekyll); o commit diário de estatísticas não dispara mais deploy.

### ⚠️ Migração — quem sincroniza via Supabase (1x por conta)
Rode no **SQL Editor** do projeto Supabase **do calendário** (o mesmo do botão ☁️):
```sql
alter table cal_sync add column if not exists categories text;
```
Sem rodar, tudo continua funcionando — só as categorias ficam locais até o comando ser executado. Abra a **2.4.0 em todos os aparelhos**; enquanto um aparelho estiver na 2.3.x ele não lê o formato novo de eventos, mas **não há perda de dados** (ao atualizar, tudo aparece mesclado).

---

## [2.3.1] — Junho 2026

### 🐛 Corrigido
- **Listas desaparecendo entre dispositivos** — uma lista criada em um aparelho podia sumir quando o outro aparelho (ainda com a aba Listas vazia) sincronizava: o estado vazio sobrescrevia o da nuvem. Agora o sync **mescla item a item** em vez de substituir tudo — nenhum aparelho apaga o que outro criou. Excluir uma lista ou item continua se propagando para os outros aparelhos, e o **Desfazer** reverte normalmente.

### ⚠️ Para valer nos dois aparelhos
Abra a **2.3.1** em **todos** os dispositivos (pode ser preciso fechar e reabrir o app uma vez). **Não precisa mexer no Supabase.** Enquanto um aparelho continuar na 2.3.0, ele não exibe as listas no formato novo — mas **não há mais perda de dados**: ao atualizar, tudo reaparece.

---

## [2.3.0] — Junho 2026

### 🆕 Adicionado
- **Aba Listas** — listas nomeadas de tarefas **sem horário** (ex.: supermercado, viagem a trabalho, pendências). Crie a lista, adicione itens com a mesma praticidade do ✅ Tarefas de hoje (Enter/＋, dar check, excluir com **Desfazer**); contador `feitos/total` por lista; mesma aba **📋 Listas** no celular e no computador. Sincroniza via Supabase e entra no backup JSON.
- **Reordenar arrastando (drag & drop)** — reorganize as listas e os itens dentro de uma lista. No computador, arraste; no celular, **segure ~500ms** e arraste. Não atrapalha a captura: tocar para checar/excluir e **rolar** a lista continuam instantâneos.

### 🔧 Alterado
- Aba **"Próximos" / "Lista"** substituída pela nova **📋 Listas** — os próximos eventos continuam acessíveis pela aba **Mês** + mini-calendário da barra lateral.

### 🐛 Corrigido
- Drag das Listas no celular: o long-press deixou de disparar a seleção de texto/lupa do sistema, que travava o arrasto.

### ⚠️ Migração — quem sincroniza via Supabase
Rode **uma vez** no SQL Editor do seu Supabase do calendário:
```sql
alter table cal_sync add column if not exists lists text;
```
Sem isso, as listas funcionam, mas ficam **só no dispositivo** (o resto do sync não é afetado).

---

## [2.2.0] — Junho 2026

### 📱 Mobile — Experiência aprimorada

#### 🆕 Adicionado
- **Janela flutuante de dia** — ao tocar num dia na aba Mês, abre um card flutuante com visual polido (margens, cantos arredondados, sombra), listando todos os eventos do dia com horário e opção de ir para o dia completo
- **Ícone 📝 na janela flutuante** — eventos com notas exibem o ícone ao lado do título; toque abre o editor de notas diretamente, sem passar pelo menu de contexto
- **Drag & drop de notas no mobile** — reordene cards de notas com long press (400ms) + arrastamento; ghost visual com rotação durante o drag
- **Abas Mês/Semana visíveis no Stats** — o modal de estatísticas agora exibe as duas abas de período também no mobile (estavam ocultas)

#### 🆕 Adicionado
- **Histórico de tarefas** — botão 📋 no painel "Tarefas de hoje" abre modal com todas as tarefas de dias anteriores, agrupadas por data (mais recentes primeiro) com status ✅/⬜ e contagem de concluídas; purge automático de tarefas com mais de 90 dias

#### 🔧 Melhorado
- **FAB translúcido** — botão flutuante + no mobile agora tem fundo semitransparente (76% opacidade + backdrop-filter blur), permitindo ver o conteúdo por baixo; toque restaura opacidade total como feedback
- Formulário de evento no mobile alinha ao topo visível e rola automaticamente até o campo focado, evitando que o teclado cubra o conteúdo

---

### 🖥️ Desktop — Experiência aprimorada

#### 🆕 Adicionado
- **Janela flutuante de dia na aba Mês** — clicar num dia abre painel flutuante com lista de eventos, menu de contexto por clique direito e botão para abrir o dia completo
- **Menu de contexto no painel do dia** — clique direito nos eventos do day panel agora abre o menu de contexto (Editar, Notas, Pular, Excluir)
- **Ícone 📝 ao lado do título no painel do dia** — eventos com notas exibem o ícone 📝 (15px) ao lado do título; clique abre o editor de notas diretamente

---

### 🔄 Rotinas

#### 🆕 Adicionado
- **Dias de descanso em rotinas diárias** — rotinas com frequência "Todos os dias" podem ter dias de folga definidos; a sequência (streak) não é quebrada nos dias de descanso configurados
- **Dashboard de progresso na aba Rotinas** — heatmap anual de check-ins, métricas de streaks e barras de progresso por rotina
- **Ordenação por horário na aba Hoje** — rotinas do dia aparecem na ordem do horário definido (sem horário vão para o final)

#### 🔧 Melhorado
- **Ordenação por horário na aba Rotinas** — lista de rotinas agora também é ordenada por horário (igual à aba Hoje), em vez de ordem de criação
- Frequência simplificada: removida a opção "Personalizado" que era idêntica a "Dias da semana"; agora só duas opções claras: **Todos os dias** e **Dias da semana**
- A lista de rotinas exibe os dias selecionados explicitamente (ex: "Seg, Ter, Qui") em vez do genérico "Dias úteis"

---

### 🗂️ Categorias de Eventos

#### 🆕 Adicionado
- **Gerenciamento de categorias** — botão ⚙️ Gerenciar no formulário de evento permite criar categorias personalizadas (nome + emoji) e excluir as existentes; grid visual com 44 emojis para seleção rápida
- Ícones das categorias personalizadas aparecem automaticamente nas pílulas do calendário, aba Próximos, busca e notificações

---

### ✍️ Aba Revisão

#### 🔧 Melhorado
- **Cards de estatísticas padronizados** — Eventos, Rotinas e Tarefas agora têm layout idêntico: fração `X/Y` à esquerda, `%` à direita e barra de progresso na base, na cor do tema ativo
- Eventos agora exibem `concluídos/total` em vez de apenas o total

---

### 🎨 Densidade / Tema

#### 🆕 Adicionado
- **Nível de densidade "Grande"** — novo nível de espaçamento acima do Normal, para telas maiores ou preferência por mais espaço
- **Botão ativo destacado** — o botão da densidade em uso fica com borda e fundo na cor do tema (igual ao comportamento dos temas)

#### 🔧 Melhorado
- Densidade agora cobre todas as abas: Rotinas, Revisão, Notas, Busca e Sidebar — antes só funcionava em Mês, Hoje, Semana e Próximos

---

### 📝 Notas

#### 🆕 Adicionado
- **Drag & drop para reordenar notas** — arraste os cards na aba Notas para reorganizar a ordem manualmente (desktop e mobile)
- **Toast com Desfazer** — exclusão de eventos, notas, rotinas e tarefas exibe toast com botão "Desfazer" por alguns segundos

---

### 📊 Analytics

#### 🆕 Adicionado
- **Horas por categoria no modal Stats** — nova seção "⏱ Horas por categoria" exibe barras horizontais com o tempo total por categoria (horas + minutos) no período selecionado (Mês ou Semana); label inclui contagem de eventos entre parênteses; exibe mensagem quando não há eventos com horário definido no período

---

### 🎨 Cores de eventos por categoria

#### 🔧 Melhorado
- **Pílulas (Mês) e blocos (Semana) agora usam a cor da categoria** em vez da cor por tipo de recorrência; fundo da pílula: cor da categoria a ~13% de opacidade; texto: cor da categoria saturada; fundo do bloco semana: cor da categoria a ~9% de opacidade (nível mantido); borda esquerda permanece associada ao calendário em ambas as views; fallback: cor própria do evento → cor do calendário; `--pill-ev-color` atualizado para refletir categoria (mobile dots)

---

### 🔍 Busca — painel de detalhes do evento

#### 🆕 Adicionado
- **Search Result Panel** — clicar num resultado da busca abre painel flutuante com detalhes do evento em vez de abrir o formulário de edição diretamente; mostra: título (com riscado se concluído), data + hora, localização, calendário (se não Geral), tags, trecho da descrição (3 linhas) e indicador "📝 Tem anotações" se houver nota; para eventos recorrentes, exibe a próxima ocorrência a partir de hoje; rodapé com botões [📝 Notas] [✏️ Editar] [⋯ menu de contexto]; right-click no corpo (desktop) e long press (mobile) abrem o ctx menu; ações do ctx menu fecham o painel automaticamente; reutiliza CSS `.mds-sheet` / `.mds-overlay` sem HTML novo

---

### 🎓 Onboarding

#### 🆕 Adicionado
- **Guia rápido para novos usuários** — modal com 3 slides exibido automaticamente na primeira visita; apresenta os diferenciais do app (gratuito/offline/sem conta), as 7 visualizações e o campo de criação rápida; dots de progresso animados; botão "Pular" ou "Começar 🚀" no último slide; re-acessível via botão "📖 Guia rápido" no rodapé do sidebar; estado salvo em `cal_onboarding_done` no localStorage

---

### ⚡ Quick add

#### 🆕 Adicionado
- **Campo de criação rápida** — disponível no header (desktop) e como segundo row do header (mobile, com botão ⚡); cria o evento diretamente ao pressionar Enter ou ⚡, sem abrir formulário; parser extrai: hora (`14h`, `14h30`, `14:30`), data relativa (`hoje`, `amanhã`), dia da semana (`segunda`, `terça-feira`…), **categoria** (match pelo nome contra as categorias salvas) e **calendário** (match pelo nome); o restante vira o título; se a categoria tiver template, aplica duração configurada; fallback 60 min; local do template aplicado ao evento; toast com Desfazer por 5s; Esc limpa e desfoca

---

### 📋 Templates de categoria

#### 🆕 Adicionado
- **Duração e local padrão por categoria** — ao clicar em uma categoria no formulário de evento, a hora de fim é calculada automaticamente (início + duração configurada) e o local padrão é preenchido se estiver vazio; configuração via botão ⏱ no painel ⚙️ Gerenciar de cada categoria; templates salvos em `cal_cat_templates` no localStorage; não aplica ao editar evento existente

---

### ⌨️ Atalhos de teclado

#### 🆕 Adicionado
- **Atalhos globais de navegação** — `N` novo evento, `T` ir para hoje, `←` período anterior, `→` próximo período, `Esc` fechar modal aberto, `?` lista de atalhos; desativados enquanto o foco está em campo de texto ou modal aberto; lista de atalhos exibida em modal dedicado criado dinamicamente

---

### ⚡ Performance e Qualidade de Código

#### 🔧 Melhorado
- Memoização de `buildEvMap` — mapa de eventos não é reconstruído desnecessariamente a cada render
- Cache de referências DOM frequentes — reduz buscas no DOM em operações repetitivas
- Throttle no SW fetch — verificação de alertas limitada a 1× por 30s para não sobrecarregar em fetch intensivo
- Parser ICS mais robusto — suporte a line folding, DTEND multi-dia, UNTIL e COUNT; compatibilidade ampliada com exportações do Google Calendar e Apple Calendar

#### 🔒 Segurança
- Corrigidas vulnerabilidades de XSS em campos de entrada do formulário
- Tratamento correto do token OAuth do Google Calendar (não exposto em logs)
- Erros silenciosos (`catch` vazios) substituídos por tratamento explícito com feedback ao usuário

---

### 🐛 Correções

- **Régua de horas da aba Semana alinhada** — labels e slots desalinhados no mobile porque `todayCard` comprimia os slots (sem `flex-shrink:0`) enquanto os labels tinham `flex-shrink:0`; corrigido com `align-items:flex-start` e `flex-shrink:0` nos slots; altura das labels também ajustada por densidade
- **Rotina com dia de descanso aparecia na aba Hoje** — `getRoutinesForToday()` não verificava `restDays`; corrigido
- **Drag Top 3 não funcionava no desktop** — HTML5 drag API falha em containers `overflow:auto` (Chrome); substituído por custom mouse drag com `document.elementsFromPoint()` no desktop; mobile continua com HTML5 drag (funciona porque `todayCard` tem `overflow:visible`)
- **PWA instalável no desktop** — `manifest.json` atualizado: `orientation:any` (antes travava em retrato) e `display_override:window-controls-overlay`

---

---

### 🎨 Modos de Design — Classic / Lumina / Crystal

#### 🆕 Adicionado
- **3 modos de design** — Classic (padrão), ✨ Lumina (glass morphism) e 💎 Crystal (transparência máxima); selecionados via botão "Tema & Design" no header; estado salvo em `cal_design` no localStorage
- **Design Lumina** (antigo "Extra") — alternativa visual com glass morphism, aurora gradient e floating cards
- **Aurora gradient no fundo** — dois gradientes radiais sutis (azul e roxo) sobrepostos ao `var(--bg)` do tema ativo
- **Variável `--surface-glass`** por tema — light `rgba(255,255,255,.82)`; Aurora `rgba(26,29,46,.84)`; Ardósia `rgba(37,45,64,.84)` — usada em todos os floating cards
- **Header como floating card** — `backdrop-filter:blur(20px)` + `--surface-glass` + `border-radius:18px` + `margin:8px 12px 6px`; aurora visível nas margens
- **Sidebar com 4 cards flutuantes separados** — fundo transparente; cada seção (ano/nav, calendários, mini-calendários, rodapé) é um card glass independente com `backdrop-filter:blur(16px)` + borda + sombra
- **Aba Mês — card transparente** — `#monthCard` sem fundo, borda ou sombra; aurora visível entre os days; dias do mês com `background:var(--surface)` (card sólido); dias adjacentes sem fundo + borda ghost (efeito fantasma)
- **Aba Semana — colunas flutuantes** — `#weekCard` transparente; cada dia tem 2 cards separados: tag do dia (cor `--dow-bg` do tema, `border-radius:12px`, sombra) e coluna de eventos (glass `--surface-glass`, `backdrop-filter:blur(12px)`, `border-radius:12px`, separados por `margin-bottom:5px`); `column-gap:6px` entre colunas; coluna de horas transparente
- **Cal-footer glass card** — `backdrop-filter:blur(12px)` + `border-radius:12px!important` + `overflow:hidden`; standalone em todas as abas com footer visível
- **Labels `.dow`** (Dom/Seg/Ter no cabeçalho do mês) com `border-radius:8px` + padding
- **Tooltip nos slots da Semana** — hover em qualquer mini-bloco exibe caixa com intervalo de hora, dia da semana, data e CTA "Clique para agendar"

#### 🔧 Melhorado
- Todos os `color-mix()` substituídos por `rgba()`/`var()` — compatibilidade Chrome/Windows onde `color-mix()` falhava silenciosamente
- `backdrop-filter` removido de cards sem transparência real (sem ganho visual e sem custo de stacking context)
- `.week-time-spacer` transparente (eliminado bloquinho branco no canto da coluna de horas na aba Semana)

---

### 📋 Rodapé — simplificado (ambos os designs)

#### 🆕 Adicionado
- **Botão GitHub no rodapé** — ícone do GitHub (SVG inline) ao lado de Apoiar/Avaliações, abrindo o repositório do projeto em nova aba; ordem do rodapé padronizada para **GitHub → Apoiar → Avaliações → ©**

#### 🔧 Melhorado
- Removidas 7 tags de legenda por recorrência (Único/Diário/Semanal/Quinzenal/Mensal/Anual/Person.) — sistema migrou para cores por categoria; labels eram misleading
- Progresso `X/Y` exibido apenas na aba Mês; oculto em Semana e Próximos
- Label 🔄 Rotina exibida apenas na aba Mês; oculta nas demais
- Contagem bruta do banco (`62 eventos`) removida — sem contexto útil para o usuário

---

### 🐛 Correções

- **Pílula de feriado desproporcional** — `font-size` 8px → 9.5px; `padding` 1px 4px → 2px 5px; emoji 7px → 9px; agora proporcional às demais pílulas (ambos os designs)
- **Dias adjacentes na aba Mês (Design Extra)** — fundo era branco (herdado da base); corrigido para transparente; borda em força total via `border:1px solid var(--border)` sem `opacity`

---

### 💎 Design Crystal — Transparência máxima

#### 🆕 Adicionado
- **Design Crystal** (`body.design-extra.design-crystal`) — herda toda a estrutura do Lumina e sobrepõe backgrounds com opacidade mínima (`--surface-crystal` por tema: light `rgba(255,255,255,.12)`, Aurora `rgba(26,29,46,.18)`, Ardósia `rgba(37,45,64,.18)`) + blur mais intenso (22–28px)
- `--surface-crystal` definida em todos os 5 temas e no `:root` como fallback
- Header, 4 cards sidebar, cal-footer: `--surface-crystal` + `backdrop-filter:blur(28px/22px)`
- Aba Mês — dias do mês atual: `--surface-crystal` + `backdrop-filter:blur(8px)` (vidro fosco vs adjacentes transparentes) + `border:1.5px solid var(--muted)` para destaque; `border:2.5px solid var(--accent)` no dia atual com anel glow
- Aba Semana — tag do dia: perde cor sólida do tema → glass crystal; coluna de eventos: crystal
- Cal-cards (Hoje/Próximos/Rotinas/Revisão/Notas): `--surface-crystal` + `backdrop-filter`
- Cards internos (metric, stat, mood): `transparent` + só borda
- `--input-bg:var(--surface-crystal)` sobreposta — todos os campos de texto (tarefas, busca, textarea) ficam crystal automaticamente
- `.upcoming-ev`: crystal; `.now-line-time`: `--surface-glass` (legível); `.rv-filter-chip`: crystal
- Modais/popups/sheets: mantém `--surface-glass` para preservar leitura

---

### 🎨 Ajustes visuais gerais (todos os designs)

#### 🔧 Melhorado
- **Botões 🔔 e ☁️ (`hbtn-accent`)** — `background` igualado a `var(--surface2)` (mesmo fundo dos outros botões do header)
- **Efeito fantasma em pílulas de dias adjacentes** — `.day.other-month .ev-pill/.ev-more: opacity:.28 + pointer-events:none` aplicado no **Classic** (base CSS) e no **Lumina/Crystal** (já existia)
- **Dia atual aba Mês (Lumina)** — `border:2px solid var(--accent)` + `box-shadow:0 0 0 1px var(--accent)` — anel duplo na cor do tema
- **Eventos da semana** — `text-shadow` sutil adicionado no Lumina; mais intenso no Crystal — melhora leitura em temas escuros (Aurora/Ardósia)
- **`.mobile-qa-bar` (mobile)** — glass morphism completo com `border-radius:18px` + `margin:0 12px 6px` (alinhado ao header)
- **Rotação de tela (mobile)** — `"orientation"` removido do `manifest.json` (`"any"` ignorava o bloqueio do sistema); `screen.orientation.lock('portrait')` como fallback em PWA

#### 🐛 Corrigido
- Popup bloqueado no Chrome Android — `beforeinstallprompt handler` removido (causava o indicador "Sempre mostrar")

---

### ⚖️ Conformidade Legal Brasileira

#### 🆕 Adicionado
- **`PRIVACY.md`** — Aviso de Privacidade conforme **LGPD** (Lei 13.709/2018) com modelo de 3 camadas de responsabilidade, bases legais (Art. 7º), direitos do titular (Art. 18), tratamento ATPP conforme Resolução CD/ANPD nº 2/2022
- **`SECURITY.md`** — Política de Segurança e Plano de Resposta a Incidentes conforme Resolução CD/ANPD nº 15/2024; canal de update via banner + CHANGELOG como mecanismo de **culpa concorrente** (CC Art. 945 + CDC Art. 12 §3º + Lei 9.609 Art. 8º)
- **`ACCESSIBILITY.md`** — Declaração de Acessibilidade conforme **Lei 13.146/2015 (LBI Art. 63)** + WCAG 2.2 nível AA parcial + ABNT NBR 17225:2025
- **`DATA_INVENTORY.md`** — Inventário simplificado de tratamento conforme LGPD Art. 37 e Resolução ANPD 2/2022 Art. 7º (regime ATPP)
- **`TERMS.md` v2.0** — novas seções 6 (obrigações do usuário sobre atualizações + culpa concorrente), 8 (acessibilidade), 9 (uso por menores conforme ECA Digital — Lei 15.211/2025), 10 (matriz de conformidade legal)

#### Enquadramento legal aplicado
- **Agente:** Pessoa Natural (desenvolvedor independente)
- **Porte:** ATPP (Agente de Tratamento de Pequeno Porte) — Resolução CD/ANPD nº 2/2022 Art. 4º
- **Encarregado (DPO):** dispensado, mas canal de comunicação publicado
- **Sem tratamento de alto risco** — sem dados sensíveis em larga escala, sem profiling, sem decisões automatizadas

---

### 🔒 Hardening de Segurança — XSS, CSP e backend

#### 🐛 Corrigido (críticos)
- **XSS persistente em avaliações** (vetor um-para-muitos) — campos `r.name`, `r.comment` e `r.date` agora passam por `esc()` antes do `innerHTML`. Atacante podia injetar `<img src=x onerror=...>` em comment via Supabase compartilhado e roubar tokens OAuth de TODOS os usuários que abrissem o modal de avaliações. Severidade: 🟠 Alta
- **Ausência de Content-Security-Policy** — adicionada meta tag CSP no `<head>` com `script-src`, `connect-src`, `img-src`, `form-action`, `object-src` restritivos. Mesmo XSS futuro fica impossibilitado de exfiltrar dados para domínio externo (defesa em profundidade)

#### 🔧 Melhorado (XSS médios)
- **Select de calendários** — `esc()` em `c.id`, `c.name` e validação regex em `c.color` (previne CSS injection)
- **DOMPurify integrado** — biblioteca de sanitização de HTML rico carregada via CDN (`cdnjs/dompurify@3.0.8`); helper `safeHtml()` com fallback para `esc()` se CDN falhar
  - Aplicado no editor de notas por evento e notas standalone
  - Bloqueia XSS persistente via import de JSON malicioso com notas
- **Cards da aba Notas** — `esc()` em `n.title`, `n.id` e `preview(n.content)`; validação regex de `n.color`

#### 🛡️ Backend (Supabase compartilhado)
- **Constraints SQL na tabela `app_reviews`** — limites de tamanho (name ≤ 60, comment ≤ 1000), bloqueio de `<script>/<iframe>/javascript:/on*=` via CHECK constraints
- **Rate limit por trigger** — 5 minutos entre reviews do mesmo nome + project_id; previne flood/spam
- **Defesa em 4 camadas:** `esc()` (texto) + DOMPurify (HTML rico) + CSP (rede) + constraints SQL (banco)

---

### 🧹 Qualidade de Código — análise profunda

#### 🐛 Corrigido
- **Listener duplicado em `exportIcsBtn`** — clicar em "Exportar .ics" baixava o arquivo duas vezes e mostrava o toast em duplicidade (bloco idêntico repetido nas linhas 4917 e 4923)
- **TypeError no parser de .ics com `COUNT=N`** — `const d` reatribuído no loop quebrava import de eventos recorrentes do Google Calendar (formato `RRULE:FREQ=WEEKLY;COUNT=5`); corrigido para `let d`
- **Handler `transitionend` vazio** no `supabaseOverlay` — resíduo de debug que não fazia nada; removido

#### 🔒 Hardening de dependências externas
- **Versão Supabase pinada** — de `@supabase/supabase-js@2` (que resolvia para qualquer 2.x.x) para `@supabase/supabase-js@2.45.4` (versão fixa); previne atualizações inesperadas do CDN
- Comentário no bloco de `<script>` documentando processo de atualização manual

---

---

### 📅 Google Calendar — Link do Google Meet

#### 🆕 Adicionado
- **Link do Meet nos eventos sincronizados** — `hangoutLink` e `conferenceData` agora incluídos nos fields da API do Google Calendar; `meetLink` salvo em cada evento
- **Botão "🎥 Entrar no Google Meet"** — exibido no card do dia, popup do evento (pílula no modo mês), modal de edição e card de alerta
- **Botão 📋 copiar link** — ao lado do botão de entrar, em todos os pontos; muda para ✓ por 1,5s como feedback; permite abrir em qualquer navegador
- **Link no alerta** — quando o alerta OS notification dispara, mostra ação `[🎥 Abrir Meet]` que abre o Meet diretamente; útil quando o usuário está em outro app

---

### 🔔 Alertas — OS Notification

#### 🔧 Melhorado
- **Card in-app removido** — alerta agora é exclusivamente via OS notification do sistema (Windows/macOS/Android); card interno era redundante quando o usuário já está olhando o app
- **Ações dinâmicas por tipo de evento:**
  - Com Meet: `[🎥 Abrir Meet]` + `[+30 min]`
  - Sem Meet: `[+30 min]` + `[+1 hora]`
  - Clicar no corpo → abre o calendário
- **Notificações com app fechado** — timers internos no SW + heartbeat PING 25s mantêm SW ativo para disparar alertas mesmo com a janela fechada (desde que Chrome esteja rodando)

#### 🐛 Corrigido
- Alerta não re-disparava após testes — `firedAlerts` era marcado como fired mesmo sem o usuário ver; agora limpa ao salvar o evento editado
- OS notification duplicada — handler `MARK_FIRED` no SW evita que SW e main thread mostrem notificação ao mesmo tempo

---

### 🐛 Correções

- **Evento deletado voltava após sync Google Calendar** — ao receber payload do Supabase com evento removido, `gcalMarkDeleted()` agora é chamado automaticamente; impede que o Google Calendar reimporte o evento na próxima sync
- **Meet link não aparecia em eventos já sincronizados** — branch `else` do pull GCal atualiza `meetLink` independente do timestamp; painel do dia atualizado imediatamente após sync

---

## [2.1.0] — Abril 2026

### 📱 Mobile — Experiência aprimorada

#### 🆕 Adicionado
- **Bottom Navigation Bar** — barra fixa com 6 abas (Hoje, Mês, Semana, Lista, Rotinas, Revisão)
- **FAB flutuante (＋)** — botão de novo evento sempre acessível no mobile
- **Vista Semana mobile** — exibe 1 dia por vez com 7 chips de navegação no topo; swipe lateral troca o dia
- **Formulário de evento fullscreen** — sobe em tela cheia com animação; título e botões Salvar/Cancelar fixos (sticky)
- **Drum roll de hora** — seletor de hora e minuto com rolagem vertical (scroll snap) no lugar do picker nativo, evitando bugs de posicionamento no Chrome Android
- **Swipe lateral** no `calMain` para navegar entre meses e dias da semana
- **Long press** em eventos do painel do dia e vista semana → menu de contexto em pills
- **Opção "📅 Mover para…"** no menu de contexto — entra em modo de seleção de dia com banner e botão Cancelar
- **Backdrop invisível** no menu de contexto — toque fora fecha o menu sem propagar para o calendário
- **Botão "✕ Cancelar"** no menu de contexto
- **Vista Mês — dots coloridos** — pílulas viram pontos de 8px com cor do evento via `--pill-ev-color`

#### 🔧 Melhorado
- Header mobile simplificado — visíveis apenas Stats, Tema, Alertas e Nuvem; demais opções acessíveis pelo menu ⋯
- Clique em evento na grade do mês (mobile) redireciona para o painel do dia em vez de abrir edição direta (imprecisão de toque)
- Long press desabilitado nas pílulas da grade do mês no mobile (sem precisão suficiente); mantido no painel do dia e vista semana
- `user-select:none` e `touch-callout:none` em pílulas e menu de contexto — elimina seleção de texto indesejada no long press
- Campos de formulário com `font-size:16px` — evita zoom automático do iOS ao focar inputs
- Scroll corrigido no mobile: `body/app/main` com `height:auto` e `overflow:visible` em vez do layout fixo do desktop

#### 🗂 Categorias atualizadas
- Removidas dos atalhos rápidos: Rotina, Pessoal
- Adicionadas: **NAPNE, Pesquisa, Extensão, TCC, Viagem, Saúde**
- Rotina e Pessoal mantidas no mapa de ícones para compatibilidade com eventos existentes

---

## [2.0.0] — Abril 2026

### 🆕 Adicionado
- **Vista Hoje** — painel de foco diário com anel de progresso, Top 3 prioridades (drag & drop), compromissos do dia, rotinas e tarefas
- **Top 3 com Drag & Drop** — arraste eventos, rotinas ou tarefas para definir as 3 prioridades do dia; substituição por sobreposição
- **Rotinas** — sistema completo de hábitos com frequência diária/semanal/personalizada, dias da semana e check-in diário
- **Tarefas do dia** — lista leve de afazeres com adição inline
- **Revisão Diária** — reflexão guiada com avaliação por emoji, campos estruturados e histórico das últimas 7 revisões
- **Captura rápida** na barra lateral — texto vira tarefa; horário ou @ vira evento
- **Sistema de doações PIX** — QR Code gerado localmente (padrão EMV Banco Central), código Copia e Cola, fluxo de agradecimento personalizado
- **Sistema de avaliações** — usuários avaliam com estrelas e comentários; modal de visualização com ranking e distribuição
- **Sincronização Google Calendar** — OAuth2 bidirecional via Google Calendar API; importar e sincronizar
- **Termos de uso** (TERMS.md) — documento legal completo para o repositório GitHub
- Botões "☕ Apoiar" e "⭐ Avaliações" no rodapé
- Versão padrão de abertura alterada para **Vista Hoje**

### 🔧 Melhorado
- Vista Hoje como view padrão ao abrir o calendário
- Supabase sync expandido para incluir rotinas, tarefas, revisões e top3
- Backup JSON v5 incluindo todos os novos dados
- Atalhos de teclado expandidos: 0–5 para todas as vistas

### 🐛 Corrigido
- Bug crítico: `_cloudSaveTimer2` não declarado causava falha silenciosa ao salvar eventos com categoria+cor
- Handler do botão Salvar envolvido em try-catch para erros visíveis via toast

---

## [1.5.1] — Março 2026

### 🐛 Corrigido
- Erro de sintaxe JavaScript na linha 2367 (`}` faltando em `renderMonth`)
- Atalhos de teclado interferindo com bloco de notas (`contentEditable`)
- Dupla notificação de alerta corrigida com debounce em `scheduleAlerts`

---

## [1.5.0] — Março 2026

### 🆕 Adicionado
- **Bloco de Notas por evento** — editor rico com negrito, itálico, sublinhado, listas, alinhamento, tamanho de fonte, cor de texto, marca-texto; auto-save 800ms; ícone 📝 na pílula; incluído no backup JSON
- **Multi-calendário** — crie agendas com cores individuais; ocultar/mostrar; associar evento a calendário
- **Menu de contexto (botão direito)** — Editar, 📝 Notas, ⏭ Pular ocorrência, 🗑 Excluir
- **Pular ocorrência** — remove apenas uma data de uma série recorrente sem cancelar as demais
- **Check-in na vista Semana** — checkbox colorido nas pílulas semanais com estado tachado
- **Resize na vista Semana** — arraste borda inferior do evento para alterar duração (snap 15 min)
- **PDF Visual** — exporta mês atual como PDF A4 paisagem via html2canvas + jsPDF
- **Exportar/Importar .ics** — compatível com Google Calendar, Apple Calendar e Outlook
- **Responsivo para celular** — hamburger ☰, painel do dia deslizante, layout adaptado
- **Estatísticas Mês/Semana** — tabs com taxa de conclusão, horas, por categoria, dia da semana e turno

### 🔧 Melhorado
- Atalhos de teclado bloqueados em campos de texto e contenteditable
- Drag & Drop com flag `_dragId` para evitar click após dragend

---

## [1.4.0] — Fevereiro 2026

### 🆕 Adicionado
- **Sincronização Supabase** — botão ☁️, auto-sync ao abrir, debounce 1.5s, offline-first com localStorage
- Campo de seletor de calendário no formulário de eventos
- Barra de tags com filtro por clique
- Modal de configuração Supabase com teste de conexão

### 🔧 Melhorado
- Notificações reescritas com `setTimeout` agendado (não polling) — mais confiáveis em segundo plano
- Som de alerta com Web Audio API (chime C5–E5–G5)

---

## [1.3.0] — Janeiro 2026

### 🆕 Adicionado
- **Alertas com notificação do SO** — Windows Action Center / macOS Notification Center
- Soneca de alertas (+30 min, +1h, +3h, Amanhã)
- **Drag & Drop** entre dias na vista Mês com borda tracejada no destino
- **Heatmap** de densidade de eventos na grade do mês
- **Painel do Dia** com linha do tempo, check-in, botão de adicionar
- **Feriados nacionais** automáticos — fixos + móveis via algoritmo da Páscoa (válido para qualquer ano)
- **Contador regressivo** nas pílulas de eventos futuros

---

## [1.2.0] — Dezembro 2025

### 🆕 Adicionado
- **Vista Semana** com grade horária 6h–23h e linha do "agora"
- **Vista Próximos Eventos** — lista cronológica 60 dias
- **5 temas visuais** — Oceano, Sereno, Aurora, Marfim, Ardósia
- Modo compacto e normal
- **Barra lateral** com 12 mini-meses e pontinhos coloridos por evento
- Animação de slide ao navegar entre meses
- **Estatísticas básicas** do mês

---

## [1.1.0] — Novembro 2025

### 🆕 Adicionado
- Eventos recorrentes completos — RRULE: diário, semanal, quinzenal, mensal, anual e personalizado
- Check-in individual por ocorrência em eventos recorrentes
- Tags livres com filtro
- Detecção de conflitos de horário em tempo real
- Sugestão automática de horário livre
- Exportar backup JSON e importar
- Categoria de eventos com cores lembradas automaticamente

---

## [1.0.0] — Outubro 2025

### 🚀 Lançamento inicial
- Grade mensal navegável com eventos de um dia
- Formulário de criação/edição de eventos (título, categoria, cor, data, hora, local, descrição)
- Armazenamento em `localStorage`
- 5 categorias com ícones (Aula, Reunião, Rotina, Pessoal, CPA)
- Navegação por mês com atalho para Hoje
- Suporte a fuso horário America/Fortaleza (Maranhão)
- Impressão com CSS otimizado

---

*© 2026 MGC Dev — Marlon Gomes da Costa · Projeto pessoal e independente*
