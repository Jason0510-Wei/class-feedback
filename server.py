#!/usr/bin/env python3
"""
课后反馈助手 - 本地服务器
使用方法：python server.py
然后在浏览器中打开 http://localhost:8000
"""

import http.server
import socketserver
import os
import webbrowser

# 设置端口
PORT = 8000

# 切换到脚本所在目录
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# 创建HTTP服务器
Handler = http.server.SimpleHTTPRequestHandler

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print(f"课后反馈助手服务器已启动")
    print(f"请在浏览器中打开: http://localhost:{PORT}")
    print(f"按 Ctrl+C 停止服务器")
    
    # 自动打开浏览器
    webbrowser.open(f'http://localhost:{PORT}')
    
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n服务器已停止")