const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8000;

const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

// 安全检查：验证文件路径是否在允许的目录内
function isPathSafe(filePath) {
    const resolvedPath = path.resolve(filePath);
    const baseDir = path.resolve(__dirname);
    return resolvedPath.startsWith(baseDir);
}

// 输入验证：清理用户输入，防止 XSS
function sanitizeInput(input) {
    if (typeof input !== 'string') return '';
    // 移除 HTML 标签
    return input.replace(/<[^>]*>/g, '').substring(0, 200);
}

const server = http.createServer((req, res) => {
    // URL 解码和清理
    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    
    // 默认首页
    if (urlPath === '/') {
        urlPath = '/index.html';
    }
    
    // 构建文件路径
    const filePath = path.join(__dirname, urlPath);
    
    // 安全检查：防止路径遍历攻击
    if (!isPathSafe(filePath)) {
        res.writeHead(403);
        res.end('禁止访问');
        return;
    }
    
    const extname = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[extname] || 'application/octet-stream';
    
    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404);
                res.end('文件未找到');
            } else {
                res.writeHead(500);
                res.end('服务器错误: ' + err.code);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType + '; charset=utf-8' });
            res.end(content, 'utf-8');
        }
    });
});

// 端口冲突处理
server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
        console.log(`端口 ${PORT} 已被占用，尝试使用端口 ${PORT + 1}`);
        server.listen(PORT + 1, '0.0.0.0');
    } else {
        console.error('服务器错误:', e);
    }
});

server.listen(PORT, '0.0.0.0', () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
    console.log(`按 Ctrl+C 停止服务器`);
});