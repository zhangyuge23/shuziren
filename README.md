# 数字人视频生成平台

基于 MiniMax 音色克隆和速创API的数字人视频生成系统。

## 功能特性

- ✅ 任务管理系统 - 支持创建、编辑、删除、重试任务
- ✅ 多线程并行处理 - 支持同时处理多个任务
- ✅ 二次编辑 - 复用已上传的视频，快速生成新视频
- ✅ 阿里云OSS存储 - 使用OSS存储视频文件
- ✅ 实时进度跟踪 - 实时显示任务处理进度
- ✅ 响应式设计 - 支持移动端和桌面端

## 技术栈

- **前端**: Next.js 14 + React 18 + TypeScript + Tailwind CSS
- **后端**: Python FastAPI
- **存储**: 阿里云OSS
- **AI服务**: 
  - MiniMax (音色克隆、TTS)
  - 速创API (数字人视频生成)

## 快速开始

### 1. 安装依赖

```bash
# 前端依赖
npm install

# 后端依赖
cd backend
pip install -r requirements.txt
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并配置:

```bash
# 阿里云OSS
ALIYUN_OSS_REGION=oss-cn-beijing
ALIYUN_OSS_BUCKET=your-bucket-name
ALIYUN_OSS_ACCESS_KEY_ID=your-access-key-id
ALIYUN_OSS_ACCESS_KEY_SECRET=your-access-key-secret

# MiniMax API
MINIMAX_API_KEY=your-minimax-api-key

# 速创API
WUYIN_API_KEY=your-wuyin-api-key
```

### 3. 启动服务

```bash
# 同时启动前端和后端
npm run dev:all

# 或分别启动
npm run dev        # 前端: http://localhost:3000
npm run backend    # 后端: http://localhost:8000
```

## 工作流程

1. **上传视频** - 用户上传包含人脸的视频
2. **输入文本** - 输入数字人要说的内容
3. **音色克隆** - 使用 MiniMax 从视频中克隆音色
4. **生成音频** - 使用克隆的音色生成TTS音频
5. **视频合成** - 使用速创API合成最终数字人视频

## 项目结构

```
├── src/                    # Next.js 前端源码
│   ├── app/               # 页面和路由
│   ├── components/        # React 组件
│   ├── hooks/             # 自定义 Hooks
│   ├── lib/               # 工具库
│   └── types/             # TypeScript 类型定义
├── backend/               # Python FastAPI 后端
│   ├── api/               # API 路由
│   ├── services/          # 业务逻辑服务
│   └── main.py            # 应用入口
└── public/                # 静态资源
```

## API 接口

### 任务管理

- `GET /api/backend/tasks` - 获取所有任务
- `POST /api/backend/tasks` - 创建新任务
- `PUT /api/backend/tasks/{id}` - 更新任务
- `DELETE /api/backend/tasks/{id}` - 删除任务

### 视频处理

- `POST /api/backend/upload-video` - 上传视频到OSS
- `POST /api/backend/separate-audio` - 音频分离
- `POST /api/backend/clone-voice` - 音色克隆
- `POST /api/backend/generate-video` - 生成数字人视频

## 许可证

MIT
