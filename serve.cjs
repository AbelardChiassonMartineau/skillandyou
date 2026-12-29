const http = require('http');
const fs = require('fs');
const path = require('path');
const root = __dirname;
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json','.pdf':'application/pdf',
  '.PDF':'application/pdf','.txt':'text/plain; charset=utf-8'};
const port = Number(process.env.PORT || 8080);
http.createServer((req,res) => {
  let name;
  try { name = decodeURIComponent(new URL(req.url,'http://localhost').pathname); }
  catch { res.writeHead(400); res.end(); return; }
  const file = path.resolve(root,'.'+(name === '/' ? '/index.html' : name));
  if (!file.startsWith(root+path.sep)) { res.writeHead(404); res.end(); return; }
  fs.readFile(file,(err,data) => {
    if (err) { res.writeHead(404); res.end('Fichier introuvable'); return; }
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream'});
    res.end(data);
  });
}).listen(port,'127.0.0.1',() => console.log('PC Lab : http://127.0.0.1:'+port));
