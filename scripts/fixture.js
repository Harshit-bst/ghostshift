const http = require('node:http');
const fs = require('node:fs');
http
  .createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(fs.readFileSync('browser/fixture.html'));
  })
  .listen(4179, '127.0.0.1');
