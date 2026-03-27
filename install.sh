#!/bin/bash

set -e

echo "🚀 开始安装数字人视频生成平台..."

echo "📦 安装前端依赖..."
npm install

echo "📦 安装后端依赖..."
cd backend
pip install -r requirements.txt

echo "✅ 安装完成！"

echo ""
echo "📝 请按照以下步骤配置环境变量："
echo "1. 复制 .env.example 为 .env"
echo "2. 配置阿里云OSS参数"
echo "3. 配置MiniMax API密钥"
echo "4. 配置速创API密钥"
echo ""

echo "🚀 启动服务："
echo "前端: npm run dev"
echo "后端: npm run backend"
echo "同时启动: npm run dev:all"
