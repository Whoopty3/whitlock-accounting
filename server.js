const http = require("node:http");
const { readFile, writeFile, mkdir } = require("node:fs/promises");
const { createReadStream } = require("node:fs");
const path = require("node:path");

const root = __dirname;
const dataDir = process.env.DATA_DIR || path.join(root, "data");
const consultationsFile = path.join(dataDir, "consultations.json");
const port = Number(process.env.PORT || 5173);
const host = process.env.HOST || "0.0.0.0";

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function sendJson(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function safePagePath(urlPath) {
  const cleanPath = urlPath === "/" ? "/index.html" : urlPath;
  const decodedPath = decodeURIComponent(cleanPath);
  const filePath = path.normalize(path.join(root, decodedPath));

  if (!filePath.startsWith(root)) return null;
  return filePath;
}

async function readRequestBody(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) {
      throw new Error("Request body is too large.");
    }
  }
  return body;
}

async function saveConsultation(payload) {
  const consultation = {
    id: `consultation_${Date.now()}`,
    createdAt: new Date().toISOString(),
    name: String(payload.name || "").trim(),
    email: String(payload.email || "").trim(),
    need: String(payload.need || "").trim(),
    notes: String(payload.notes || "").trim(),
    selectedService: String(payload.selectedService || "Not selected").trim(),
    estimateRange: String(payload.estimateRange || "Not calculated yet").trim(),
  };

  if (!isValidConsultation(consultation)) {
    return consultation;
  }

  await mkdir(dataDir, { recursive: true });

  let existing = [];
  try {
    existing = JSON.parse(await readFile(consultationsFile, "utf8"));
  } catch {
    existing = [];
  }

  existing.push(consultation);
  await writeFile(consultationsFile, `${JSON.stringify(existing, null, 2)}\n`);
  return consultation;
}

function isValidConsultation(consultation) {
  return consultation.name && consultation.email.includes("@") && consultation.need;
}

async function handleApi(request, response, url) {
  if (request.method === "GET" && url.pathname === "/api/health") {
    sendJson(response, 200, { ok: true, service: "Whitlock Accounting backend" });
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/consultations") {
    try {
      const body = await readRequestBody(request);
      const payload = body ? JSON.parse(body) : {};
      const consultation = await saveConsultation(payload);

      if (!isValidConsultation(consultation)) {
        sendJson(response, 400, { ok: false, message: "Name, valid email, and main need are required." });
        return;
      }

      sendJson(response, 201, { ok: true, consultation });
    } catch (error) {
      sendJson(response, 400, { ok: false, message: error.message || "Unable to save consultation." });
    }
    return;
  }

  sendJson(response, 404, { ok: false, message: "API route not found." });
}

async function handleStatic(request, response, url) {
  const filePath = safePagePath(url.pathname);
  if (!filePath) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  const ext = path.extname(filePath);
  const contentType = contentTypes[ext] || "application/octet-stream";

  createReadStream(filePath)
    .on("error", () => {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Page not found");
    })
    .once("open", () => {
      response.writeHead(200, { "Content-Type": contentType });
    })
    .pipe(response);
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (url.pathname.startsWith("/api/")) {
    await handleApi(request, response, url);
    return;
  }

  await handleStatic(request, response, url);
});

server.listen(port, host, () => {
  console.log(`Whitlock Accounting backend running at http://${host}:${port}`);
});
