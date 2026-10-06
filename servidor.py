"""Interface HTTP local para as duas partes do trabalho, sem alterar o núcleo."""

import json
import os
import time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from indice_invertido import consultar_palavra_exata, consultar_por_prefixo
from parte2_busca import SistemaDeBusca
from parte1_autocomplete import montar_trie_inicial


RAIZ = Path(__file__).resolve().parent
WEB = RAIZ / "web"
# Estas rotas entregam os arquivos da tela quando o navegador pede.
ARQUIVOS_WEB = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/style.css": ("style.css", "text/css; charset=utf-8"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
}

# O cadastro e a busca nos documentos usam Tries separadas.
autocomplete = montar_trie_inicial()
documentos = SistemaDeBusca()


class Interface(BaseHTTPRequestHandler):
    def responder_json(self, dados, status=200):
        # Enviamos os dados em JSON para o JavaScript preencher a tela.
        corpo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        # As consultas e os pedidos de estatísticas chegam por GET.
        rota = urlsplit(self.path)
        if rota.path in ARQUIVOS_WEB:
            nome, tipo = ARQUIVOS_WEB[rota.path]
            corpo = (WEB / nome).read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", tipo)
            self.send_header("Content-Length", str(len(corpo)))
            self.end_headers()
            self.wfile.write(corpo)
            return

        if rota.path == "/api/state":
            # A tela usa estes valores reais para preencher o rodapé.
            self.responder_json({
                "autocomplete_total": len(autocomplete),
                "documentos": [os.path.basename(caminho) for caminho in documentos.arquivos],
                "total_palavras": documentos.total_palavras,
                "termos_distintos": len(documentos.vocabulario),
                "palavras_trie": len(documentos.trie),
                "tempo_trie_ms": documentos.tempo_construcao_trie * 1000,
                "tempo_indice_ms": documentos.tempo_construcao_indice * 1000,
            })
            return

        if rota.path in ("/api/autocomplete", "/api/documentos"):
            parametros = parse_qs(rota.query)
            modo = parametros.get("modo", [""])[0]
            termo = parametros.get("termo", [""])[0].strip().lower()
            if modo not in ("palavra", "prefixo") or not termo:
                self.responder_json({"erro": "Informe uma palavra ou prefixo para consultar."}, 400)
                return
            # Medimos a busca nas estruturas antes de enviar a resposta ao navegador.
            inicio = time.perf_counter()
            if rota.path == "/api/autocomplete":
                resultado = (autocomplete.buscar(termo) if modo == "palavra"
                             else autocomplete.buscar_prefixo(termo))
            else:
                resultado = (consultar_palavra_exata(documentos.indice_invertido, termo)
                             if modo == "palavra" else
                             consultar_por_prefixo(documentos.trie, documentos.indice_invertido, termo))
            self.responder_json({
                "termo": termo,
                "modo": modo,
                "resultado": resultado,
                "tempo_ms": (time.perf_counter() - inicio) * 1000,
            })
            return
        self.send_error(404, "Página não encontrada")

    def do_POST(self):
        # O POST recebe a palavra enviada pelo formulário de cadastro.
        if urlsplit(self.path).path != "/api/autocomplete/inserir":
            self.send_error(404, "Página não encontrada")
            return
        try:
            # Conferimos o tamanho e os dados do pedido antes de inserir a palavra.
            tamanho = int(self.headers.get("Content-Length", "0"))
            if tamanho < 1 or tamanho > 4096:
                raise ValueError()
            dados = json.loads(self.rfile.read(tamanho))
            palavra = dados["palavra"].strip().lower()
            if not palavra:
                raise ValueError()
        except (ValueError, KeyError, TypeError, AttributeError, json.JSONDecodeError):
            self.responder_json({"erro": "Digite uma palavra para inserir."}, 400)
            return
        ja_existia = autocomplete.buscar(palavra)
        autocomplete.inserir(palavra)
        self.responder_json({"palavra": palavra, "ja_existia": ja_existia,
                             "autocomplete_total": len(autocomplete)})


def main():
    # Montamos as estruturas uma vez e as reutilizamos nas consultas da tela.
    documentos.inicializar()
    servidor = HTTPServer(("127.0.0.1", 8000), Interface)
    print("Interface disponível em http://127.0.0.1:8000")
    print("Pressione Ctrl+C para encerrar.")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        servidor.server_close()


if __name__ == "__main__":
    main()
