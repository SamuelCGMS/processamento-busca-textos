"""Menu de busca por palavra ou prefixo nos documentos .txt."""

import os
import time
from typing import Dict, List, Set

from indice_invertido import (
    construir_trie_com_vocabulario,
    consultar_palavra_exata,
    consultar_por_prefixo,
    processar_documentos,
)
from trie import Trie

# Assim os arquivos são encontrados mesmo quando o programa é aberto de outra pasta.
PASTA_PROJETO = os.path.dirname(os.path.abspath(__file__))
PASTA_DOCUMENTOS = os.path.join(PASTA_PROJETO, "documentos")
CAMINHO_STOPWORDS = os.path.join(PASTA_PROJETO, "stopwords.txt")


class SistemaDeBusca:
    """Guarda os documentos, o índice, a Trie e as estatísticas exibidas no menu."""

    def __init__(self) -> None:
        self.arquivos: List[str] = []
        self.indice_invertido: Dict[str, Set[str]] = {}
        self.vocabulario: Set[str] = set()
        self.total_palavras: int = 0
        self.trie: Trie = Trie()
        self.tempo_construcao_indice: float = 0.0
        self.tempo_construcao_trie: float = 0.0

    def inicializar(self) -> None:
        # Primeiro processamos os textos e montamos o índice, de onde vem o vocabulário.
        (
            self.arquivos,
            self.indice_invertido,
            self.vocabulario,
            self.total_palavras,
            self.tempo_construcao_indice,
        ) = processar_documentos(PASTA_DOCUMENTOS, CAMINHO_STOPWORDS)

        # A Trie recebe esse vocabulário, e medimos sua construção separadamente.
        inicio_trie = time.perf_counter()
        self.trie = construir_trie_com_vocabulario(self.vocabulario)
        self.tempo_construcao_trie = time.perf_counter() - inicio_trie


def exibir_cabecalho(sistema: SistemaDeBusca) -> None:
    print("=" * 48)
    print("        SISTEMA DE BUSCA EM DOCUMENTOS")
    print("=" * 48)
    print(f"Documentos processados: {len(sistema.arquivos)}")
    print(f"Total de palavras: {sistema.total_palavras}")
    print(f"Termos distintos: {len(sistema.vocabulario)}")
    print("1 - Buscar palavra")
    print("2 - Buscar por prefixo")
    print("3 - Listar documentos")
    print("4 - Exibir estatísticas")
    print("5 - Sair")


def opcao_buscar_palavra(sistema: SistemaDeBusca) -> None:
    palavra = input("Digite a palavra: ").strip()
    # Medimos só a consulta, sem incluir a digitação nem a impressão do resultado.
    inicio = time.perf_counter()
    arquivos = consultar_palavra_exata(sistema.indice_invertido, palavra)
    duracao = time.perf_counter() - inicio

    if arquivos:
        print(f'Encontrada em {len(arquivos)} arquivo(s):')
        for nome in arquivos:
            print(f"  - {nome}")
    else:
        print(f'A palavra "{palavra.lower()}" não foi encontrada em nenhum documento.')
    print(f"(tempo da consulta: {duracao * 1000:.4f} ms)")


def opcao_buscar_prefixo(sistema: SistemaDeBusca) -> None:
    prefixo = input("Digite o prefixo: ").strip()
    # A consulta encontra os termos na Trie e pega os arquivos de cada um no índice.
    inicio = time.perf_counter()
    resultado = consultar_por_prefixo(sistema.trie, sistema.indice_invertido, prefixo)
    duracao = time.perf_counter() - inicio

    if resultado:
        print("Palavras encontradas:")
        for palavra, arquivos in resultado.items():
            print(f"  {palavra} -> {', '.join(arquivos)}")
    else:
        print("Nenhuma palavra encontrada para esse prefixo.")
    print(f"(tempo da consulta: {duracao * 1000:.4f} ms)")


def opcao_listar_documentos(sistema: SistemaDeBusca) -> None:
    if not sistema.arquivos:
        print("Nenhum documento foi processado.")
        return
    print("Documentos processados:")
    for caminho in sistema.arquivos:
        print(f"  - {os.path.basename(caminho)}")


def opcao_exibir_estatisticas(sistema: SistemaDeBusca) -> None:
    print("Estatísticas do sistema:")
    print(f"  Quantidade de documentos processados: {len(sistema.arquivos)}")
    print(f"  Total de palavras (após tokenização):  {sistema.total_palavras}")
    print(f"  Termos distintos (vocabulário):        {len(sistema.vocabulario)}")
    print(f"  Palavras armazenadas na Trie:           {len(sistema.trie)}")
    print(f"  Tempo de construção da Trie:            {sistema.tempo_construcao_trie * 1000:.4f} ms")
    print(f"  Tempo de construção do índice invertido:{sistema.tempo_construcao_indice * 1000:.4f} ms")


def main() -> None:
    sistema = SistemaDeBusca()
    print("Processando documentos, aguarde...")
    try:
        sistema.inicializar()
    except (OSError, UnicodeError) as erro:
        print(f"Erro ao processar os documentos: {erro}")
        return
    print("Processamento concluído!\n")

    # Reaproveitamos as estruturas carregadas enquanto o usuário faz novas consultas.
    while True:
        exibir_cabecalho(sistema)
        opcao = input("Escolha uma opção: ").strip()
        print()

        if opcao == "1":
            opcao_buscar_palavra(sistema)
        elif opcao == "2":
            opcao_buscar_prefixo(sistema)
        elif opcao == "3":
            opcao_listar_documentos(sistema)
        elif opcao == "4":
            opcao_exibir_estatisticas(sistema)
        elif opcao == "5":
            print("Encerrando o programa. Até logo!")
            break
        else:
            print("Opção inválida. Tente novamente.")
        print()


if __name__ == "__main__":
    main()
