/* global process */
/**
 * Conecta el portal de documentos con el Google Drive de InterRenta (una sola vez).
 *
 *   node scripts/google-drive-auth.mjs <CLIENT_ID> <CLIENT_SECRET>
 *
 * Abre el navegador para iniciar sesión con la cuenta de Google de InterRenta y
 * aceptar el permiso. Al terminar, la página del navegador muestra el
 * GOOGLE_REFRESH_TOKEN para pegarlo en Vercel (no se imprime en la terminal).
 *
 * El cliente OAuth debe ser de tipo "App de escritorio" (Desktop app).
 */
import http from "node:http";
import { exec } from "node:child_process";

const [clientId, clientSecret] = process.argv.slice(2);
if (!clientId || !clientSecret) {
  console.error("Uso: node scripts/google-drive-auth.mjs <CLIENT_ID> <CLIENT_SECRET>");
  process.exit(1);
}

const PORT = 53682;
const redirect = `http://127.0.0.1:${PORT}`;
const authUrl =
  "https://accounts.google.com/o/oauth2/v2/auth?" +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirect,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/drive.file",
    access_type: "offline",
    prompt: "consent",
  });

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const page = (body) =>
  `<!doctype html><meta charset="utf-8"><title>InterRenta · Drive</title><body style="font:16px system-ui;max-width:640px;margin:48px auto;padding:0 20px;color:#1d1a15">${body}</body>`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, redirect);
  const code = url.searchParams.get("code");
  if (!code) {
    res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
    res.end(page(`<p>No llegó el permiso (${esc(url.searchParams.get("error") || "sin código")}). Cierra y vuelve a intentarlo.</p>`));
    return;
  }
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirect, grant_type: "authorization_code" }),
  });
  const json = await r.json().catch(() => ({}));
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  if (!json.refresh_token) {
    res.end(page(`<p>Google no entregó el token (${esc(json.error_description || json.error || r.status)}).</p>`));
  } else {
    res.end(
      page(`<h2>¡Listo! Drive conectado.</h2>
<p>Copia este valor y pégalo en Vercel → Settings → Environment Variables como <b>GOOGLE_REFRESH_TOKEN</b> (marcado como Sensitive):</p>
<textarea readonly style="width:100%;height:110px;font:14px monospace" onclick="this.select()">${esc(json.refresh_token)}</textarea>
<p><button onclick="navigator.clipboard.writeText(document.querySelector('textarea').value);this.textContent='Copiado'">Copiar</button></p>
<p style="color:#666">Es una llave: no la compartas por chat ni correo. Ya puedes cerrar esta pestaña.</p>`),
    );
  }
  console.log("Listo: revisa el navegador. Ya puedes cerrar esta ventana.");
  setTimeout(() => process.exit(0), 500);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Abriendo el navegador para conectar Google Drive…");
  const open = process.platform === "win32" ? `start "" "${authUrl}"` : process.platform === "darwin" ? `open "${authUrl}"` : `xdg-open "${authUrl}"`;
  exec(open);
  console.log(`Si no se abrió, copia esta dirección en el navegador:\n${authUrl}`);
});
