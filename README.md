# Trabalho Prático A1 — Processamento e Busca de Textos

Neste trabalho, implementamos uma Trie para cadastrar e consultar palavras.
Depois, reutilizamos essa estrutura na busca em documentos, junto de um
índice invertido que relaciona cada palavra aos arquivos em que ela aparece.

O [relatório em PDF](Relatorio_A1.pdf) apresenta a solução, os resultados e
a análise de complexidade.

## Como executar

É necessário ter **Python 3.9 ou superior**. Os menus de terminal usam apenas
a biblioteca padrão. A interface web também usa Flask para receber os pedidos
do navegador; a Trie e o índice invertido continuam implementados por nós.

Depois de extrair o ZIP, abra um terminal na pasta `processamento-busca-textos`,
onde estão este README e os arquivos Python. No Windows, você também pode
usar `py` no lugar de `python`, se o inicializador estiver instalado.

### Parte I — Cadastro de palavras

```bash
python parte1_autocomplete.py
```

O menu permite inserir palavras, verificar se uma palavra existe e listar
as palavras que começam com um prefixo. Você pode repetir as consultas até
escolher sair.

### Parte II — Busca nos documentos

```bash
python parte2_busca.py
```

O programa lê os arquivos da pasta `documentos/` e abre um menu para buscar
por palavra exata ou prefixo, listar os documentos e consultar as estatísticas.
O tempo de cada busca aparece junto ao resultado.

### Interface web

Antes da primeira execução da web, instale a dependência:

```bash
python -m pip install -r requirements.txt
```

Depois, inicie o servidor:

```bash
python servidor.py
```

Mantenha o terminal aberto e acesse **http://127.0.0.1:8000** no navegador.
Para encerrar o servidor, pressione `Ctrl+C` no terminal.

As abas **Autocomplete / Prefixo** e **Palavra Exata** consultam os documentos.
A aba **Palavras cadastradas** consulta a Trie da Parte I, e o botão
**Inserir Palavra** adiciona palavras a ela. O rodapé mostra as estatísticas
da parte selecionada.

O visual da web carrega estilos, fontes e ícones pela internet. Os menus
de terminal funcionam sem internet, e todas as buscas são feitas pelo Python
localmente.

## Arquivos principais

```text
processamento-busca-textos/
├── documentos/             # textos usados nas buscas
├── web/                    # HTML, CSS e JavaScript da interface
├── trie.py                 # implementação da Trie
├── preprocessamento.py     # separação das palavras e remoção de stopwords
├── indice_invertido.py     # índice e consultas nos documentos
├── parte1_autocomplete.py  # menu da Parte I
├── parte2_busca.py         # menu da Parte II
├── servidor.py             # servidor Flask da interface
├── requirements.txt        # dependência da interface web
├── palavras_iniciais.txt   # palavras iniciais da Parte I
├── stopwords.txt           # palavras removidas no pré-processamento
├── README.md
└── Relatorio_A1.pdf
```

## Como as buscas funcionam

Na Parte I, as palavras do TXT e as inseridas durante a execução entram na Trie:

```mermaid
flowchart LR
    A["Palavras iniciais e novas palavras"] --> B["Trie do cadastro"]
    B --> C["Busca exata ou por prefixo"]
```

Na Parte II, os textos passam por tokenização e remoção de stopwords.
As palavras restantes formam o índice invertido e o vocabulário da Trie:

```mermaid
flowchart TD
    A["Prefixo"] --> B["Trie do vocabulário"]
    B --> C["Termos encontrados"]
    C --> D["Índice invertido (dict)"]
    E["Palavra exata"] --> D
    D --> F["Documentos correspondentes"]
```

As duas partes usam a mesma classe Trie, mas guardam conjuntos de palavras
separados. Inserir uma palavra no cadastro não modifica os documentos.

## Base e exemplos de consulta

A base tem **12 documentos**, com **9.079 palavras após a tokenização**,
**5.798 após remover as stopwords** e **1.747 termos distintos**. A Trie dos
documentos armazena esses 1.747 termos. O cadastro da Parte I começa com
**104 palavras**.

Algumas consultas para experimentar:

- No cadastro, busque o prefixo `comp` ou a palavra exata `computador`.
- Nos documentos, `algoritmos` retorna seis arquivos na busca exata;
  o prefixo `comput` retorna quatro termos e os documentos correspondentes.
- `zzzzinexistente` permite conferir o resultado de uma busca sem correspondência.

O total de palavras é contado antes de remover as stopwords. Os tempos de
construção e consulta variam entre execuções; uma medição isolada não comprova
a complexidade dos algoritmos.

## Alterando os dados

- Para mudar o cadastro inicial, edite `palavras_iniciais.txt`, mantendo uma
  palavra por linha, e execute o programa novamente.
- Para ampliar os documentos, coloque novos arquivos `.txt` em `documentos/`.
  Todos os arquivos dessa pasta são processados na próxima execução.

Reinicie o servidor para carregar alterações nos arquivos. As palavras
inseridas pelo menu ou pela web ficam apenas na sessão em que foram cadastradas.

## Roteiros para apresentação

Os HTMLs da pasta `apresentacao/` abrem diretamente no navegador, sem servidor.
Cada roteiro tem abas e explicações resumidas ou completas dos trechos de código.

- [Trie e autocomplete](apresentacao/1-trie-autocomplete.html)
- [Processamento e índice invertido](apresentacao/2-processamento-indice.html)
- [Integração e demonstração](apresentacao/3-integracao-demonstracao.html)
