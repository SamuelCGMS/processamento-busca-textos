"""Trie usada no autocomplete e na busca por prefixo dos documentos."""

from typing import Dict, List, Optional


class NoTrie:
    """Guarda os próximos caracteres e indica se uma palavra termina neste nó."""

    def __init__(self) -> None:
        self.filhos: Dict[str, "NoTrie"] = {}
        self.fim_de_palavra: bool = False


class Trie:
    """Armazena palavras letra por letra, compartilhando os prefixos iguais."""

    def __init__(self) -> None:
        self.raiz = NoTrie()
        self._total_palavras = 0

    def inserir(self, palavra: str) -> None:
        """Insere uma palavra não vazia, criando os nós que faltam.

        O total só aumenta se ela ainda não estava cadastrada.
        """
        if not palavra:
            return
        no = self.raiz
        for caractere in palavra:
            # Se este trecho já existe, aproveitamos os nós do prefixo compartilhado.
            if caractere not in no.filhos:
                no.filhos[caractere] = NoTrie()
            no = no.filhos[caractere]
        if not no.fim_de_palavra:
            # Essa marca distingue uma palavra completa de um trecho, como "comp".
            no.fim_de_palavra = True
            self._total_palavras += 1

    def buscar(self, palavra: str) -> bool:
        """Só encontra a palavra se o último nó estiver marcado como fim."""
        no = self._encontrar_no(palavra)
        return no is not None and no.fim_de_palavra

    def buscar_prefixo(self, prefixo: str) -> List[str]:
        """Encontra o nó do prefixo e coleta as palavras nele e nos nós abaixo.

        Devolve o resultado em ordem alfabética.
        """
        no = self._encontrar_no(prefixo)
        if no is None:
            return []
        resultados: List[str] = []
        self._coletar_palavras(no, prefixo, resultados)
        return sorted(resultados)

    def _encontrar_no(self, sequencia: str) -> Optional[NoTrie]:
        no = self.raiz
        for caractere in sequencia:
            if caractere not in no.filhos:
                return None
            no = no.filhos[caractere]
        return no

    def _coletar_palavras(self, no: NoTrie, prefixo_atual: str, resultados: List[str]) -> None:
        """Percorre o nó e seus filhos, guardando só caminhos que formam palavras."""
        if no.fim_de_palavra:
            resultados.append(prefixo_atual)
        # A recursão percorre cada ramo em profundidade (DFS), juntando suas letras.
        for caractere, filho in no.filhos.items():
            self._coletar_palavras(filho, prefixo_atual + caractere, resultados)

    def __len__(self) -> int:
        """Quantidade de palavras distintas na Trie."""
        return self._total_palavras
