"""Menu para inserir palavras e consultar a Trie por palavra ou prefixo."""

from pathlib import Path

from trie import Trie

# Partimos da pasta deste arquivo para encontrar o TXT mesmo abrindo de outra pasta.
CAMINHO_PALAVRAS = Path(__file__).resolve().parent / "palavras_iniciais.txt"


def montar_trie_inicial() -> Trie:
    trie = Trie()
    # Lemos a lista só ao iniciar; depois, as consultas são feitas na Trie.
    with CAMINHO_PALAVRAS.open(encoding="utf-8") as arquivo:
        for linha in arquivo:
            palavra = linha.strip().lower()
            if palavra:
                trie.inserir(palavra)
    return trie


def exibir_cabecalho(trie: Trie) -> None:
    print("=" * 40)
    print("       AUTOCOMPLETE COM TRIE")
    print("=" * 40)
    print(f"Palavras cadastradas: {len(trie)}")
    print("1 - Buscar palavra")
    print("2 - Buscar por prefixo")
    print("3 - Inserir nova palavra")
    print("4 - Sair")


def opcao_buscar_palavra(trie: Trie) -> None:
    palavra = input("Digite a palavra: ").strip().lower()
    if trie.buscar(palavra):
        print(f'A palavra "{palavra}" existe na Trie.')
    else:
        print(f'A palavra "{palavra}" NÃO existe na Trie.')


def opcao_buscar_prefixo(trie: Trie) -> None:
    prefixo = input("Digite o prefixo: ").strip().lower()
    encontradas = trie.buscar_prefixo(prefixo)
    if encontradas:
        print("Palavras encontradas:")
        for palavra in encontradas:
            print(f"  {palavra}")
    else:
        print("Nenhuma palavra encontrada para esse prefixo.")


def opcao_inserir_palavra(trie: Trie) -> None:
    palavra = input("Digite a nova palavra: ").strip().lower()
    if not palavra:
        print("Palavra vazia não pode ser inserida.")
        return
    # A nova palavra fica nesta execução. Ela não é gravada no TXT.
    trie.inserir(palavra)
    print(f'Palavra "{palavra}" inserida com sucesso.')


def main() -> None:
    trie = montar_trie_inicial()

    # Mantemos a mesma Trie para usar as palavras cadastradas nas próximas consultas.
    while True:
        exibir_cabecalho(trie)
        opcao = input("Escolha uma opção: ").strip()
        print()

        if opcao == "1":
            opcao_buscar_palavra(trie)
        elif opcao == "2":
            opcao_buscar_prefixo(trie)
        elif opcao == "3":
            opcao_inserir_palavra(trie)
        elif opcao == "4":
            print("Encerrando o programa. Até logo!")
            break
        else:
            print("Opção inválida. Tente novamente.")
        print()


if __name__ == "__main__":
    main()
