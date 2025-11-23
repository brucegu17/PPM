#!/bin/bash

# 定义颜色输出，方便阅读
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}   🚀 [从容·生活] 项目自动化构建工具   ${NC}"
echo -e "${BLUE}=========================================${NC}"

# 0. 检查源文件是否存在
# 我们假设用户将 App.jsx 和 deploy.sh 下载到了同一个目录
SOURCE_FILE="App.jsx"

echo -e "${GREEN}1. 检查源代码文件...${NC}"
if [ ! -f "$SOURCE_FILE" ]; then
    echo -e "${RED}❌ 错误: 未找到 $SOURCE_FILE 文件。${NC}"
    echo -e "${YELLOW}👉 请确保您已经下载了 'App.jsx' 文件，并且它和本脚本在同一个文件夹内。${NC}"
    exit 1
fi
echo "✅ 找到源代码: $SOURCE_FILE"

# 1. 检查 Node.js 环境
echo -e "${GREEN}2. 检查开发环境 (Node.js)...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ 错误: 未检测到 Node.js。${NC}"
    echo "👉 请访问 https://nodejs.org/ 下载并安装最新版 (LTS)。"
    exit 1
fi
echo "✅ Node.js 已安装: $(node -v)"

# 2. 创建项目
PROJECT_NAME="calm-life-project"
if [ -d "$PROJECT_NAME" ]; then
    echo -e "${YELLOW}⚠️  目录 $PROJECT_NAME 已存在，将跳过创建步骤，尝试进行更新...${NC}"
else
    echo -e "${GREEN}3. 正在创建 Vite React 项目...${NC}"
    # 使用 --yes 自动确认
    npm create vite@latest "$PROJECT_NAME" -- --template react
fi

cd "$PROJECT_NAME" || exit

# 3. 安装依赖
echo -e "${GREEN}4. 正在安装依赖库...${NC}"
echo "☕️ 正在下载 React, Tailwind CSS, Lucide 图标库... (取决于网速，请耐心等待)"
npm install
npm install -D tailwindcss postcss autoprefixer
npm install lucide-react

# 4. 配置 Tailwind
echo -e "${GREEN}5. 配置样式系统...${NC}"
npx tailwindcss init -p

# 写入 tailwind.config.js
cat > tailwind.config.js <<EOF
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
EOF

# 写入 index.css
cat > src/index.css <<EOF
@tailwind base;
@tailwind components;
@tailwind utilities;
EOF

# 5. 部署业务代码 (关键步骤)
echo -e "${GREEN}6. 正在部署业务逻辑...${NC}"

# 将外部的 App.jsx 复制到项目的 src 目录中覆盖原文件
cp "../$SOURCE_FILE" src/App.jsx

if [ $? -eq 0 ]; then
    echo "✅ 业务代码部署成功！"
else
    echo -e "${RED}❌ 代码复制失败，请检查文件权限。${NC}"
    exit 1
fi

# 6. 启动项目
echo -e "${BLUE}=========================================${NC}"
echo -e "${GREEN}🎉 构建完成！正在启动服务...${NC}"
echo -e "${BLUE}=========================================${NC}"
echo "🌏 浏览器将自动打开。如果未打开，请手动访问终端中显示的 Local 链接。"

# 启动开发服务器
npm run dev -- --open