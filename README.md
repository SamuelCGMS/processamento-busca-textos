# Trabalho Prático A1 — Processamento e Busca de Textos

O projeto tem dois programas. O primeiro cadastra palavras em uma Trie e
permite buscá-las pelo nome ou pelo começo. O segundo lê os documentos
`.txt`, remove as stopwords e monta um índice que liga cada palavra
restante aos arquivos em que ela aparece. Para buscar por prefixo, cria
outra Trie com a mesma implementação usada no primeiro programa.

## Requisitos

- Python 3.8 ou superior. Não são necessárias bibliotecas externas.
  A Trie e o índice invertido são próprios; a interface opcional usa apenas
  módulos da biblioteca padrão.

## Estrutura do projeto

```
faculdadeproj/
├── documentos/                 # arquivos .txt usados no trabalho
│   ├── algoritmos.txt
│   ├── banco_dados.txt
│   ├── engenharia_software.txt
│   ├── inteligencia_artificial.txt
│   └── redes.txt
├── trie.py                     # estrutura Trie (implementação própria)
├── preprocessamento.py         # pré-processamento textual
├── indice_invertido.py         # vocabulário, índice invertido e integração com a Trie
├── stopwords.txt               # lista de stopwords em português
├── parte1_autocomplete.py      # menu de cadastro e busca na Trie
├── main.py                     # menu de busca nos documentos
├── README.md
└── RELATORIO.md                # relatório técnico
```

## Como executar

### Interface opcional no navegador

```bash
python servidor.py
```

Abra `http://127.0.0.1:8000` no navegador. A interface usa as mesmas
estruturas Python dos menus abaixo e processa automaticamente os arquivos
`.txt` da pasta `documentos/` ao iniciar. Novos arquivos são incluídos na
próxima execução do servidor. As palavras inseridas no autocomplete ficam
disponíveis até o servidor ser encerrado. Use `Ctrl+C` para parar.

### Parte I — Autocomplete com Trie

```bash
python parte1_autocomplete.py
```

Um menu interativo permite buscar uma palavra completa, buscar por
prefixo e inserir novas palavras na Trie, até que o usuário escolha
encerrar o programa.

### Parte II — Mini mecanismo de busca

```bash
python main.py
```

Ao iniciar, o programa lê automaticamente **todos** os arquivos `.txt`
presentes na pasta `documentos/`, realiza o pré-processamento, constrói o
vocabulário, a Trie e o índice invertido, e então exibe um menu para:

1. Buscar uma palavra exata (consulta direta ao índice invertido).
2. Buscar por prefixo (usa a Trie e depois consulta o índice invertido
   para cada palavra encontrada).
3. Listar os documentos processados.
4. Exibir estatísticas (documentos processados, total de palavras,
   termos distintos, palavras na Trie, tempo de construção da Trie e do
   índice invertido).
5. Sair.

O total de palavras mostrado nas estatísticas é contado logo após a
tokenização, antes da remoção das stopwords. O tempo de construção do índice
mede apenas a inclusão dos termos e arquivos no índice, sem leitura ou
pré-processamento.

As buscas consideram as palavras que ficaram no índice depois da remoção
das stopwords.

O tempo de cada consulta (busca por palavra e por prefixo) também é
exibido, em milissegundos, logo após o resultado.

### Adicionando novos documentos

Basta colocar novos arquivos `.txt` dentro da pasta `documentos/`. Nenhum
nome de arquivo está fixado no código — na próxima execução de `main.py`
todos os arquivos presentes na pasta serão processados automaticamente.

## Observações

- A Trie foi implementada neste projeto. Nenhuma biblioteca pronta de Trie,
  índice invertido ou mecanismo de busca foi usada.
- Os itens opcionais do enunciado (stemming/lematização e busca por
  sequência de caracteres com KMP) não foram implementados, conforme
  permitido pelo enunciado.
