# Relatório Técnico — Processamento e Busca de Textos

**Disciplina:** Análise e Otimização de Sistemas
**Trabalho:** TRABALHO PRÁTICO (A1) — Unidade 2

---

## 1. Descrição geral da solução

O trabalho foi dividido em duas partes complementares, conforme o
enunciado. Na **Parte I** foi implementada, do zero, uma estrutura de
dados **Trie** e sua aplicação em um sistema de autocomplete. Na
**Parte II**, a mesma implementação de Trie foi reaproveitada na construção de um
mini mecanismo de busca capaz de processar automaticamente uma coleção
de arquivos `.txt`, pré-processar seus conteúdos, montar um vocabulário,
construir um índice invertido baseado em Hash e responder a consultas
por palavra exata e por prefixo.

Os arquivos separam a Trie (`trie.py`), o tratamento das palavras
(`preprocessamento.py`), o índice (`indice_invertido.py`) e os menus
(`parte1_autocomplete.py` e `main.py`). Assim, os dois programas usam a
mesma classe `Trie`, cada um com suas próprias palavras.

---

## 2. A Trie e as operações implementadas

A Trie (`trie.py`) é composta por nós (`NoTrie`), cada um contendo um
dicionário de filhos (um por caractere) e um marcador booleano indicando
se ali termina uma palavra válida. As três operações obrigatórias foram
implementadas sem uso de bibliotecas prontas:

- **`inserir(palavra)`**: percorre a Trie caractere a caractere,
  criando os nós que ainda não existem, e marca o último nó como fim de
  palavra.
- **`buscar(palavra)`**: percorre a Trie seguindo os caracteres da
  palavra. Retorna verdadeiro somente se o caminho existir por completo
  **e** o nó final estiver marcado como fim de palavra (isso distingue
  uma palavra completa de um simples prefixo já armazenado).
- **`buscar_prefixo(prefixo)`**: localiza o nó correspondente ao fim do
  prefixo e, a partir dele, realiza uma busca em profundidade (DFS) para
  coletar todas as palavras completas presentes na subárvore.

## 3. Autocomplete e busca por prefixo

O autocomplete (`parte1_autocomplete.py`) consiste em um menu que
permite inserir palavras, buscar uma palavra completa e buscar por
prefixo. A busca por prefixo é o núcleo do autocomplete: ao localizar o
nó final do prefixo digitado, todas as palavras alcançáveis a partir
dali são candidatas de sugestão, exatamente como ocorre em teclados de
celular e caixas de busca que sugerem palavras enquanto o usuário digita.

Na Parte II, a mesma operação de busca por prefixo é usada para localizar
quais palavras do vocabulário começam com um prefixo informado. Essas
palavras são então usadas como chave de consulta no índice invertido,
permitindo, por exemplo, buscar todos os documentos relacionados a
qualquer palavra que comece com `"comp"`.

## 4. Etapas de pré-processamento

O pré-processamento (`preprocessamento.py`) segue o pipeline exigido:

1. **Minúsculas** — todo o texto é convertido com `str.lower()`.
2. **Remoção de pontuação** — os caracteres que não são letras nem espaços
   viram separadores. Letras acentuadas são preservadas.
3. **Tokenização** — o texto resultante é dividido em palavras usando
   `split()`.
4. **Remoção de stopwords** — palavras presentes em `stopwords.txt`
   (artigos, preposições, conjunções etc.) são descartadas, pois pouco
   contribuem para a diferenciação entre documentos.

Exemplo usando a lista de stopwords deste projeto:

```
Entrada: "Os Algoritmos de Busca são muito importantes."
Saída:   algoritmos | busca | são | importantes
```

## 5. Vocabulário e índice invertido

Após remover as stopwords dos documentos, o programa reúne as palavras
distintas que restaram (o **vocabulário**) e cria uma nova Trie com elas
para permitir consultas por prefixo. É a mesma classe usada no
autocomplete, mas cada programa cria sua própria árvore.

O **índice invertido** é a estrutura central da Parte II. Um índice
"direto" mostraria a lista de palavras de cada documento
(documento → palavras). O índice é chamado de **invertido** justamente
porque inverte essa relação, associando cada **palavra** ao conjunto de
**documentos** em que ela aparece (palavra → documentos). Essa inversão
permite responder rapidamente a perguntas como "em quais
arquivos aparece o termo X?", sem percorrer todos os documentos a cada
consulta — a resposta é obtida diretamente a partir da própria estrutura
de índice.

## 6. Uso de Hash

O índice invertido foi implementado utilizando o `dict` nativo do
Python, que é internamente uma tabela hash. Uma **função hash** produz
um número a partir da chave (no caso, a palavra). A tabela usa esse
número para escolher onde começar a procurá-la. Isso é o
que permite que operações de inserção e consulta por chave tenham
complexidade **média O(1)** — ou seja, o tempo de acesso não cresce, em
média, com o número de palavras já armazenadas no índice.

Um problema inerente a tabelas hash é a **colisão**: duas chaves
diferentes podem ser mapeadas para a mesma posição da tabela. O `dict` do
Python procura outra posição livre na tabela e a redimensiona quando
necessário. A busca tem custo médio O(1), mas pode chegar a O(n) no pior
caso teórico.

## 7. Análise de complexidade das principais operações

Seja **m** o tamanho de uma palavra/prefixo, **k** o número de nós
percorridos para coletar sugestões, **r** o número de sugestões e **n**
o número de entradas em uma estrutura.

| Operação | Estrutura | Complexidade |
|---|---|---|
| `inserir(palavra)` | Trie | O(m) |
| `buscar(palavra)` | Trie | O(m) |
| `buscar_prefixo(prefixo)` | Trie | O(m + k + r log r), incluindo a ordenação da saída |
| Inserção/consulta por chave | Índice invertido (dict / Hash) | O(1) em média e O(n) no pior caso (colisões) |
| Busca sequencial em lista | — (comparação) | Até O(n·m) para comparar n palavras de tamanho m |

A busca exata na Trie percorre apenas os **m** caracteres da palavra.
Na busca por prefixo, encontrar o nó inicial também custa O(m), mas
é preciso percorrer os descendentes para reunir as sugestões e ordenar
as **r** palavras encontradas. Assim, o tempo total cresce com a
quantidade de resultados. A análise acima desconsidera o custo de
copiar e comparar as strings.

O programa mede, em tempo de execução (usando `time.perf_counter`), o
tempo gasto para incluir termos no índice, para construir a Trie e para
responder a cada consulta. A leitura e a limpeza dos textos ficam fora
da medição do índice. Esses tempos permitem observar as operações, mas
uma execução isolada não comprova a complexidade assintótica.

## 8. Exemplos de consultas e resultados

Trechos de uma execução de `main.py` com os cinco documentos incluídos
na pasta `documentos/`:

```
Documentos processados: 5
Total de palavras: 1439
Termos distintos: 521

Digite a palavra: algoritmos
Encontrada em 3 arquivo(s):
  - algoritmos.txt
  - inteligencia_artificial.txt
  - redes.txt
(tempo da consulta: 0.0022 ms)

Digite o prefixo: comp
Palavras encontradas:
  comparação -> algoritmos.txt
  compartilhamento -> redes.txt
  complexidade -> algoritmos.txt
  ...
  computação -> inteligencia_artificial.txt
(tempo da consulta: 0.0355 ms)

Estatísticas do sistema:
  Quantidade de documentos processados: 5
  Total de palavras (após tokenização):  1439
  Termos distintos (vocabulário):        521
  Palavras armazenadas na Trie:          521
  Tempo de construção da Trie:            0.8559 ms
  Tempo de construção do índice invertido:0.1981 ms
```

Nesta execução, as consultas foram resolvidas em frações de
milissegundo. Os números variam entre execuções e não devem ser tomados
como prova da análise de complexidade.

## 9. Discussão sobre limitações da solução

- A Trie implementada armazena **um nó por caractere**, o que pode gerar
  alto consumo de memória em vocabulários muito grandes com poucos
  prefixos compartilhados — uma **Trie comprimida** (Radix Tree)
  mitigaria esse problema fundindo cadeias de nós com um único filho em
  um só nó (ver seção 10, questão 6).
- O pré-processamento não realiza stemming nem lematização (itens
  opcionais do enunciado), portanto palavras com o mesmo radical (por
  exemplo, "processar" e "processamento") são tratadas como termos
  distintos no vocabulário.
- A busca por sequência de caracteres usando KMP (item opcional/bônus)
  não foi implementada, ficando a busca restrita a palavras completas e
  prefixos.
- O índice invertido em memória não persiste entre execuções. A cada
  execução do `main.py` os documentos são reprocessados do zero. Para
  grandes coleções de documentos, uma versão persistente (salva em
  disco) seria mais adequada.

---

## 10. Questões conceituais da Parte I

**1. Por que uma Trie é adequada para sistemas de autocomplete?**
Porque a busca por prefixo é uma operação nativa da estrutura: basta
percorrer os caracteres do prefixo digitado e, a partir do nó
correspondente, todas as palavras alcançáveis na subárvore são
candidatas de sugestão — sem precisar comparar o prefixo com cada
palavra do vocabulário individualmente.

**2. Qual a vantagem de uma Trie comparada com a busca sequencial em uma
lista de palavras?**
Na Trie, a **busca exata** percorre os m caracteres da palavra, com
custo O(m). A busca por prefixo localiza o nó em O(m), mas também
percorre os descendentes e ordena as sugestões. Numa lista sem índice,
encontrar palavras por comparação pode exigir examinar as n palavras,
com custo de até O(n·m) para comparações de comprimento m.

**3. Como palavras que possuem prefixos comuns são representadas na
Trie?**
Elas compartilham o mesmo caminho de nós até o ponto em que os
caracteres divergem. Por exemplo, "computador" e "computação"
compartilham os nós referentes a "c-o-m-p-u-t-a-", divergindo apenas a
partir do caractere seguinte. Isso economiza espaço em relação a
armazenar cada palavra de forma totalmente independente.

**4. Qual a complexidade de busca de uma palavra de tamanho m?**
O(m): a busca percorre exatamente um nó por caractere da palavra,
independentemente de quantas outras palavras estejam armazenadas na
Trie.

**5. Que problema de memória pode ocorrer em uma Trie tradicional?**
Cada nó mantém uma estrutura de filhos (por exemplo, um dicionário) mesmo
quando possui apenas um único filho, o que gera muitos nós "em cadeia"
com pouca informação cada. Em vocabulários muito grandes com poucos
prefixos compartilhados, isso pode consumir uma quantidade significativa
de memória, muito maior do que o necessário apenas para representar as
palavras.

**6. O que é uma Trie comprimida e como ela procura reduzir esse
problema?**
Uma Trie comprimida (também chamada de Radix Tree ou Patricia Trie)
funde sequências de nós que possuem exatamente um filho em um único
nó, armazenando um trecho (substring) da palavra em vez de um único
caractere por nó. Isso reduz drasticamente o número de nós — e,
portanto, o consumo de memória — em situações onde há longos trechos de
caracteres sem ramificação, mantendo a mesma ideia de compartilhamento
de prefixos, porém de forma mais compacta.

---

## 11. Conclusão

O projeto usa uma Trie, um índice invertido feito com `dict` e a limpeza
dos documentos antes da busca. Os tempos mostrados pelo programa ajudam
a comparar o comportamento observado com a análise de complexidade feita
na Unidade 1.
