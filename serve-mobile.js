/* HALCYON · 局域网手机访问小服务器（无第三方依赖） */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const ROOT = __dirname;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ttf': 'font/ttf', '.md': 'text/markdown; charset=utf-8',
  '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'
};
function lanAddresses() {
  const out = [];
  const skip = /vmware|virtualbox|vbox|hyper-v|vethernet|loopback|wsl|docker|tap-windows|openvpn|wireguard|zerotier|tailscale|bluetooth/i;
  const ifaces = os.networkInterfaces();
  Object.keys(ifaces).forEach((name) => {
    if (skip.test(name)) return;
    (ifaces[name] || []).forEach((item) => {
      if (item.family === 'IPv4' && !item.internal && !item.address.startsWith('169.254.')) out.push({ name, address: item.address });
    });
  });
  // Prefer Wi-Fi / WLAN addresses first, then wired Ethernet.
  out.sort((a, b) => {
    const score = (s) => /wlan|wi-?fi|wireless|无线/i.test(s) ? 0 : /以太网|ethernet|eth\d/i.test(s) ? 1 : 2;
    return score(a.name) - score(b.name);
  });
  return out;
}
const server = http.createServer((req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { 'Content-Type': 'text/plain' }); res.end('Method Not Allowed'); return; }
    let pathname;
    try { pathname = decodeURIComponent((req.url || '/').split('?')[0]); } catch { res.writeHead(400); res.end('Bad Request'); return; }
    if (pathname === '/') pathname = '/index.html';
    pathname = pathname.replace(/\\/g, '/');
    const filePath = path.resolve(ROOT, '.' + pathname);
    if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end('Forbidden'); return; }
    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404 · 找不到这个文件'); return; }
      const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store, max-age=0', 'Content-Length': stat.size });
      if (req.method === 'HEAD') { res.end(); return; }
      const stream = fs.createReadStream(filePath);
      stream.on('error', () => { try { res.destroy(); } catch {} });
      stream.pipe(res);
    });
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('500');
  }
});
function start(port, tries) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && tries > 0) { start(port + 1, tries - 1); return; }
    console.error('\n服务器启动失败：' + err.message + '\n');
    process.exit(1);
  });
  server.listen(port, '0.0.0.0', () => {
    const ips = lanAddresses();
    console.log('');
    console.log('  ✦ HALCYON · 2026 YEARBOOK · 手机访问服务器已启动');
    console.log('  ────────────────────────────────────────');
    console.log('  电脑本机:  http://localhost:' + port);
    if (ips.length) {
      ips.forEach((item, i) => console.log('  手机访问:  http://' + item.address + ':' + port + '  （' + item.name + (i === 0 ? '，优先试这个' : '') + '）'));
    } else {
      console.log('  没有检测到局域网 IP，请确认电脑已连接 Wi-Fi。');
    }
    console.log('');
    console.log('  请让手机连接和电脑同一个 Wi-Fi，然后在手机浏览器输入上面的「手机访问」地址。');
    console.log('  首次启动时如果 Windows 防火墙弹窗，请勾选「专用网络」并允许访问。');
    console.log('  这个窗口要保持开启；按 Ctrl+C 可以停止。');
    console.log('  （照片只保存在你手机浏览器本地，不会上传到电脑或云端。）');
    console.log('');
  });
}
start(Number(process.env.PORT) || 8080, 20);
