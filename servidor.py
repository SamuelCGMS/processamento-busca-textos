"""Servidor local que liga a interface às duas partes do trabalho."""

import os
import time
from pathlib import Path

from flask import Flask, jsonify, request

from indice_invertido import consultar_palavra_exata, consultar_por_prefixo
from parte2_busca import SistemaDeBusca
from parte1_autocomplete import montar_trie_inicial


# O Flask entrega os arquivos da pasta web nas mesmas URLs usadas pela tela.
WEB = Path(__file__).resolve().parent / "web"
app = Flask(__name__, static_folder=str(WEB), static_url_path="")
app.json.ensure_ascii = False

# Cada parte tem sua própria Trie, carregada uma vez para todas as consultas.
autocomplete = montar_trie_inicial()
documentos = SistemaDeBusca()
documentos.inicializar()


@app.after_request
def evitar_cache_api(resposta):
    if request.path.startswith("/api/"):
        resposta.headers["Cache-Control"] = "no-store"
    return resposta


@app.get("/")
def pagina_inicial():
    return app.send_static_file("index.html")


@app.get("/api/state")
def estatisticas():
    # O rodapé recebe as contagens e os tempos das estruturas que estamos usando.
    return jsonify({
        "autocomplete_total": len(autocomplete),
        "documentos": [os.path.basename(caminho) for caminho in documentos.arquivos],
        "total_palavras": documentos.total_palavras,
        "termos_distintos": len(documentos.vocabulario),
        "palavras_trie": len(documentos.trie),
        "tempo_trie_ms": documentos.tempo_construcao_trie * 1000,
        "tempo_indice_ms": documentos.tempo_construcao_indice * 1000,
    })


@app.get("/api/autocomplete")
@app.get("/api/documentos")
def consultar():
    modo = request.args.get("modo", "")
    termo = request.args.get("termo", "").strip().lower()
    if modo not in ("palavra", "prefixo") or not termo:
        return jsonify(erro="Informe uma palavra ou prefixo para consultar."), 400

    # Medimos só a busca, antes de montar e enviar a resposta em JSON.
    inicio = time.perf_counter()
    if request.path == "/api/autocomplete":
        resultado = (autocomplete.buscar(termo) if modo == "palavra"
                     else autocomplete.buscar_prefixo(termo))
    else:
        resultado = (consultar_palavra_exata(documentos.indice_invertido, termo)
                     if modo == "palavra" else
                     consultar_por_prefixo(documentos.trie, documentos.indice_invertido, termo))
    tempo_ms = (time.perf_counter() - inicio) * 1000
    return jsonify(termo=termo, modo=modo, resultado=resultado, tempo_ms=tempo_ms)


@app.post("/api/autocomplete/inserir")
def inserir_palavra():
    # Validamos o pedido antes de cadastrar a palavra na Trie da Parte I.
    tamanho = request.content_length or 0
    dados = request.get_json(force=True, silent=True) if 0 < tamanho <= 4096 else None
    if not isinstance(dados, dict) or not isinstance(dados.get("palavra"), str):
        return jsonify(erro="Digite uma palavra para inserir."), 400
    palavra = dados["palavra"].strip().lower()
    if not palavra:
        return jsonify(erro="Digite uma palavra para inserir."), 400
    ja_existia = autocomplete.buscar(palavra)
    autocomplete.inserir(palavra)
    return jsonify(palavra=palavra, ja_existia=ja_existia,
                   autocomplete_total=len(autocomplete))


if __name__ == "__main__":
    print("Interface disponível em http://127.0.0.1:8000")
    print("Pressione Ctrl+C para encerrar.")
    app.run(host="127.0.0.1", port=8000, debug=False, threaded=False)
