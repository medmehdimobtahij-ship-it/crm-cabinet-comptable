"""Faux serveur MCP de Pennylane (mcp.pennylane.com) pour les tests : OAuth (enregistrement, PKCE, renouvellement) et outils
list_companies, get_company, run_operations (getDashboardFirmSidepanelsCompany). État dans PL (remis à zéro par les tests)."""
import base64
import hashlib
import json
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

PL = {"appels": []}
SOCIETES = [  # dossiers du cabinet ; « ATELIER DUO » existe deux fois (homonymes : jamais relié au hasard)
    {"id": 1, "name": "ATELIER DUPAIN", "legal_form": "Société par actions simplifiée"},
    {"id": 2, "name": "L'Atelier & Co", "legal_form": "Société à responsabilité limitée (SARL)"},
    {"id": 3, "name": "ATELIER DUO", "legal_form": "SAS"}, {"id": 4, "name": "Atelier Duo", "legal_form": "SAS"},
]
FICHES = {1: {"siret": "00000101600012"}, 2: {"siret": "000999011"}}
CONTACTS = {1: {"first_name": "Paul", "last_name": "DUPAIN", "email": "paul@atelier-dupain.test", "phone_number": "+33600000012"},
            2: {"first_name": "Léa", "last_name": "Martin", "email": "lea@atelier.fr", "phone_number": "0612345678"}}


def b64u(o):
    return base64.urlsafe_b64encode(o).decode().rstrip("=")


class FauxPennylane(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def repondre(self, code, corps, entetes=None, sse=False):
        data = (f"event: message\ndata: {json.dumps(corps)}\n\n" if sse else json.dumps(corps)).encode()
        self.send_response(code)
        self.send_header("Content-Type", "text/event-stream" if sse else "application/json")
        for k, v in (entetes or {}).items():
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if urlparse(self.path).path == "/oauth/userinfo":
            return self.repondre(200, {"email": "claire@cabinet.fr", "first_name": "Claire", "last_name": "M"})
        self.repondre(404, {})

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        brut = self.rfile.read(n).decode() if n else ""
        chemin = urlparse(self.path).path
        if chemin == "/oauth/register":
            PL["inscription"] = json.loads(brut)
            return self.repondre(201, {"client_id": "cid", "client_secret": "sec"})
        if chemin == "/oauth/token":
            q = {k: v[0] for k, v in parse_qs(brut).items()}
            if (q.get("client_id"), q.get("client_secret")) != ("cid", "sec"):
                return self.repondre(401, {"error": "invalid_client"})
            if q.get("grant_type") == "authorization_code":
                defi = b64u(hashlib.sha256(q.get("code_verifier", "").encode()).digest())
                if q.get("code") != "plc" or defi != PL.get("defi") or q.get("redirect_uri") != PL.get("retour"):
                    return self.repondre(400, {"error": "invalid_grant"})
                PL["valides"] = {"pla1"}
                return self.repondre(200, {"access_token": "pla1", "refresh_token": "plr1", "expires_in": 3600})
            return self.repondre(400, {"error": "invalid_grant"})
        if chemin == "/oauth/revoke":
            return self.repondre(200, {})
        jeton = (self.headers.get("Authorization") or "").removeprefix("Bearer ")
        if jeton not in PL.get("valides", set()):
            return self.repondre(401, {"error": "Unauthorized"})
        m = json.loads(brut)
        if m.get("method") == "initialize":
            return self.repondre(200, {"jsonrpc": "2.0", "id": m["id"], "result": {"protocolVersion": "2025-06-18", "capabilities": {}}}, {"Mcp-Session-Id": "s1"})
        if "id" not in m:
            self.send_response(202); self.send_header("Content-Length", "0"); self.end_headers()
            return
        outil, args = m["params"]["name"], m["params"]["arguments"]
        PL["appels"].append((outil, args))
        texte = lambda v: {"jsonrpc": "2.0", "id": m["id"], "result": {"content": [{"type": "text", "text": json.dumps(v)}]}}
        if outil == "list_companies":
            return self.repondre(200, texte({"companies": SOCIETES if args.get("page", 1) == 1 else []}), sse=True)
        if outil == "get_company":
            return self.repondre(200, texte({"id": args["company_id"], **FICHES.get(args["company_id"], {})}), sse=True)
        p = args.get("path_params", {})
        if args.get("operation_id") == "getDashboardFirmSidepanelsCompany":
            return self.repondre(200, texte({"id": p["id"], "main_contact": CONTACTS.get(p["id"])}), sse=True)
        return self.repondre(200, {"jsonrpc": "2.0", "id": m["id"], "result": {"isError": True, "content": [{"type": "text", "text": "inconnu"}]}})
