// server.js
const http = require("http");
const https = require("https");
const path = require("path");
const fs = require("fs");
const { URL } = require("url");

const PORT = 8080;
const PUBLIC_DIR = path.join(__dirname, "public");

function htmlDecode(input) {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripTags(str) {
  return str.replace(/<[^>]*>/g, "");
}

function extractLatestStories(html) {
  let idx = html.indexOf("Latest Stories");
  let slice = idx >= 0 ? html.slice(idx, idx + 120000) : html;

  const re =
    /<a\s+[^>]*href="(https?:\/\/time\.com\/[0-9][^"]*)".*?>(.*?)<\/a>/gi;
  const seen = new Set();
  const items = [];

  let match;
  while ((match = re.exec(slice)) !== null && items.length < 6) {
    let url = match[1];
    let titleRaw = match[2];
    let title = htmlDecode(stripTags(titleRaw)).trim();

    if (!title || title.length < 3) continue;
    if (!/^https?:\/\/time\.com\/[0-9]/.test(url)) continue;

    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    items.push({ title, link: url, date: "" });
  }

  if (!items.length) {
    items.push({ title: "Failed to parse stories", link: "#", date: "" });
  }

  return items;
}

function handleGetTimeStories(req, res) {
  https
    .get("https://time.com", (resp) => {
      let data = "";
      resp.on("data", (chunk) => (data += chunk));
      resp.on("end", () => {
        try {
          const stories = extractLatestStories(data);
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(stories));
        } catch (e) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Parse failed", details: e.message }));
        }
      });
    })
    .on("error", (err) => {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Fetch failed", details: err.message }));
    });
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && u.pathname === "/getTimeStories") {
    return handleGetTimeStories(req, res);
  }

  let filePath = path.join(
    PUBLIC_DIR,
    u.pathname === "/" ? "index.html" : u.pathname
  );

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not Found");
    } else {
      let ext = path.extname(filePath).toLowerCase();
      let type =
        {
          ".html": "text/html",
          ".css": "text/css",
          ".js": "application/javascript",
        }[ext] || "text/plain";
      res.writeHead(200, { "Content-Type": type });
      res.end(content);
    }
  });
});

server.listen(PORT, () =>
  console.log(`Server running at http://localhost:${PORT}`)
);
