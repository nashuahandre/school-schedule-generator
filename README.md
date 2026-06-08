# Horario Alpha

Aplicacao local para desenhar e preparar horarios escolares.

## Como usar

Abre o ficheiro `index.html` no browser. Nesta fase nao ha servidor nem contas:

- os dados ficam guardados no `localStorage` do browser;
- podes exportar/importar o projeto em JSON;
- podes exportar a grelha para CSV, que abre no Excel;
- podes imprimir ou guardar como PDF pela janela de impressao do browser.

## O que o alpha ja faz

- Editor semanal com 5 dias.
- Pagina de horarios por professor e por turma, com lista clicavel e grelha semanal.
- Pagina propria de turmas, com pesquisa, detalhe da turma, disciplinas, professores, salas, almoco e tardes livres.
- Pagina de aulas a gerar, que transforma formatos como `2+1` em blocos reais para o gerador.
- Grelha temporal configuravel por 5, 10 ou 15 minutos.
- Inicio e fim do dia configuraveis.
- Blocos arrastaveis para aulas, intervalos, almoco e outros tempos.
- Redimensionamento dos blocos pelo fundo do bloco.
- Validacao de sobreposicoes e blocos fora do intervalo diario.
- Cadastro inicial de professores, turmas, salas e disciplinas.
- Dados da escola em listas com pesquisa, scroll e edicao por popup.
- Professores com associacoes a turma e disciplina, marcadas como obrigatorias ou possibilidades.
- Professores com carga minima e maxima de aulas, por defeito `22-22`.
- Professores e turmas com janela propria de almoco.
- Disciplinas com salas permitidas.
- Disciplinas semestrais, com disciplina-par para alternar por semestre.
- Turmas com disciplinas e formato de blocos, como `1+1`, `2+1` ou `2+2+1`; cada numero representa um dia diferente.
- Turmas com numero desejado de tardes livres, por defeito `2`.
- Regras base: bloqueios de disponibilidade e prioridade alta para reduzir furos dos professores.
- Regras globais de geracao: almoco obrigatorio entre `12:00` e `14:00`, e tarde livre definida como nao ter aulas depois de `13:10`.
- Resumo do projeto e exportacao CSV/JSON.

## Decisao tecnica inicial

Para o alpha, a melhor escolha e uma app web local, sem backend. Isto deixa o produto simples para testar, evita custos, protege os dados dentro do computador do utilizador e permite iterar depressa.

Quando o produto estiver mais maduro, ha dois caminhos naturais:

1. Empacotar como app desktop com Tauri ou Electron, mantendo os dados locais.
2. Criar uma versao web com servidor para escolas que queiram colaboracao, backups e permississoes.

## Proximas fases

1. Separar o modelo de tempos do horario gerado.
2. Associar as aulas a gerar a colocacoes reais no horario.
3. Adicionar regras pedagogicas: maximo de furos, distribuicao por dias, limites por professor, salas compativeis.
4. Implementar o motor de geracao com pesquisa por restricoes.
5. Penalizar furos nos horarios dos professores durante a geracao.
6. Permitir edicao manual dos horarios gerados com avisos imediatos.
7. Exportar PDF por turma, professor e sala.
8. Exportar Excel com folhas separadas.
