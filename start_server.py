#!/usr/bin/env python3
"""
启动本地HTTP服务器
"""
import http.server
import socketserver
import os
import sys

PORT = 8000

# 切换到脚本所在目录
os.chdir(os.path.dirname(os.path.abspath(__file__)))

print(f"启动服务器在端口 {PORT}...")
print(f"目录: {os.getcwd()}")

try:
    Handler = http.server.SimpleHTTPRequestHandler
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"服务器运行在 http://localhost:{PORT}")
        print("按 Ctrl+C 停止服务器")
        httpd.serve_forever()
except Exception as e:
    print(f"错误: {e}")
    import traceback
    traceback.print_exc()