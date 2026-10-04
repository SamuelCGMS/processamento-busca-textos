"""Separa as palavras dos documentos e remove as stopwords."""

from typing import List, Set


def carregar_stopwords(caminho: str = "stopwords.txt") -> Set[str]:
    """Lê uma stopword por linha e ignora as linhas vazias."""
    # O conjunto permite verificar as stopwords sem percorrer a lista toda.
    with open(caminho, "r", encoding="utf-8") as arquivo:
        return {linha.strip().lower() for linha in arquivo if linha.strip()}


def tokenizar(texto: str) -> List[str]:
    """Passa para minúsculas, mantém letras e espaços em branco e separa as palavras.

    Pontuação, números e outros símbolos viram espaços.
    """
    caracteres = []
    for caractere in texto.lower():
        if caractere.isalpha() or caractere.isspace():
            caracteres.append(caractere)
        else:
            # O espaço evita juntar palavras: "dados/redes" vira "dados redes".
            caracteres.append(" ")

    sem_simbolos = "".join(caracteres)
    return sem_simbolos.split()


def remover_stopwords(tokens: List[str], stopwords: Set[str]) -> List[str]:
    return [token for token in tokens if token not in stopwords]
