"""Índice invertido dos documentos .txt.

Cada palavra mantida após remover as stopwords aponta para o conjunto de
arquivos em que aparece.
"""

import glob
import os
import time
from typing import Dict, List, Set, Tuple

from preprocessamento import carregar_stopwords, remover_stopwords, tokenizar
from trie import Trie


def listar_arquivos_txt(pasta: str) -> List[str]:
    # Procuramos os TXT na pasta para incluir novos textos sem mudar o código.
    padrao = os.path.join(pasta, "*.txt")
    return sorted(glob.glob(padrao))


def processar_documentos(
    pasta_documentos: str = "documentos",
    caminho_stopwords: str = "stopwords.txt",
) -> Tuple[List[str], Dict[str, Set[str]], Set[str], int, float]:
    """Lê os .txt, separa as palavras e monta o índice invertido.

    Retorna os arquivos lidos, o índice, o vocabulário, o total de palavras
    após a tokenização (antes de retirar as stopwords) e a soma dos tempos
    gastos para inserir palavras e arquivos no índice.
    """
    stopwords = carregar_stopwords(caminho_stopwords)
    arquivos = listar_arquivos_txt(pasta_documentos)
    if not arquivos:
        raise FileNotFoundError(f"Nenhum arquivo .txt encontrado em: {pasta_documentos}")

    # O dict usa Hash para ligar cada termo ao conjunto de arquivos em que aparece.
    indice_invertido: Dict[str, Set[str]] = {}
    total_palavras = 0
    tempo_construcao_indice = 0.0

    for caminho in arquivos:
        nome_arquivo = os.path.basename(caminho)
        with open(caminho, "r", encoding="utf-8") as arquivo:
            conteudo = arquivo.read()

        tokens = tokenizar(conteudo)
        # Contamos antes de remover as stopwords para incluí-las no total mostrado no menu.
        total_palavras += len(tokens)
        tokens = remover_stopwords(tokens, stopwords)

        # Este tempo mede só a montagem do índice, sem leitura nem limpeza.
        inicio_indice = time.perf_counter()
        for token in tokens:
            # O conjunto evita repetir o mesmo arquivo quando a palavra aparece mais de uma vez.
            if token not in indice_invertido:
                indice_invertido[token] = set()
            indice_invertido[token].add(nome_arquivo)
        tempo_construcao_indice += time.perf_counter() - inicio_indice

    # As chaves do índice já são as palavras distintas que formam o vocabulário.
    vocabulario = set(indice_invertido)
    return arquivos, indice_invertido, vocabulario, total_palavras, tempo_construcao_indice


def construir_trie_com_vocabulario(vocabulario: Set[str]) -> Trie:
    """Cria uma nova Trie com as palavras do vocabulário.

    É a mesma classe usada no autocomplete, mas uma árvore separada.
    """
    trie = Trie()
    for palavra in vocabulario:
        trie.inserir(palavra)
    return trie


def consultar_palavra_exata(indice_invertido: Dict[str, Set[str]], palavra: str) -> List[str]:
    """Devolve em ordem alfabética os arquivos registrados para a palavra.

    Se a palavra não foi indexada, devolve uma lista vazia.
    """
    arquivos = indice_invertido.get(palavra.lower(), set())
    return sorted(arquivos)


def consultar_por_prefixo(
    trie: Trie, indice_invertido: Dict[str, Set[str]], prefixo: str
) -> Dict[str, List[str]]:
    """Busca na Trie as palavras com o prefixo e consulta o índice para cada uma."""
    palavras_encontradas = trie.buscar_prefixo(prefixo.lower())
    resultado: Dict[str, List[str]] = {}
    for palavra in palavras_encontradas:
        resultado[palavra] = consultar_palavra_exata(indice_invertido, palavra)
    return resultado
