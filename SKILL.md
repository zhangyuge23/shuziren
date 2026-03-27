# 数字人API技能规范

## 概述

数字人视频生成系统，集成MiniMax音色克隆和速创API，支持并行处理多个任务。

## 核心流程

```
1. 视频上传 → 阿里云OSS存储
2. ffmpeg提取音频 → 保存为WAV格式
3. MiniMax音色克隆 → 获取克隆音频
4. 速创API合成 → 生成数字人视频
```

## API接口

### 1. MiniMax API - 音色克隆

#### 文件上传

```
URL: https://api.minimaxi.com/v1/files/upload
Method: POST
Headers: 
  Authorization: Bearer {MINIMAX_API_KEY}
Purpose: voice_clone

返回:
{
  "file": {
    "file_id": "xxx"
  }
}
```

#### 音色克隆

```
URL: https://api.minimaxi.com/v1/voice_clone
Method: POST
Headers:
  Authorization: Bearer {MINIMAX_API_KEY}
  Content-Type: application/json

Body:
{
  "file_id": "上传的音频file_id",
  "voice_id": "自定义voice_id",
  "text": "用于克隆的参考文本（10字以上）",
  "model": "speech-2.8-hd"
}

返回:
{
  "demo_audio": "https://...克隆后的音频URL",
  "base_resp": {"status_code": 0, "status_msg": "success"}
}

注意事项:
- 音频时长要求: 10秒 - 5分钟
- 音频格式: mp3, m4a, wav
- 音频大小: 不超过20MB
```

### 2. 速创API - 数字人视频生成

#### 提交任务

```
URL: https://api.wuyinkeji.com/api/async/video_digital_humans
Method: POST
Headers:
  Content-Type: application/json
  Authorization: {WUYIN_API_KEY}

Body:
{
  "videoName": "视频名称",
  "videoUrl": "视频URL（公网可访问）",
  "audioUrl": "音频URL（公网可访问）"
}

返回:
{
  "code": 200,
  "data": {
    "id": "video_xxx"
  }
}
```

#### 查询结果

```
URL: https://api.wuyinkeji.com/api/async/detail
Method: GET
Headers:
  Authorization: {WUYIN_API_KEY}
Params:
  id: video_xxx

返回:
{
  "code": 200,
  "data": {
    "status": 2,  # 0初始化 1进行中 2成功 3失败
    "result": ["生成的视频URL"],
    "message": ""
  }
}

注意事项:
- 视频时长要求: 至少10秒
- 视频需要公网可访问
- 生成可能需要较长时间（建议超时设置30分钟）
```

### 3. 阿里云OSS - 文件存储

```python
import oss2

auth = oss2.Auth(ACCESS_KEY_ID, ACCESS_KEY_SECRET)
bucket = oss2.Bucket(auth, ENDPOINT, BUCKET_NAME)

# 上传文件
result = bucket.put_object(remote_path, content)
if result.status == 200:
    # 生成签名URL（1小时有效）
    url = bucket.sign_url('GET', remote_path, 3600)

注意事项:
- 文件需要公网可访问
- 建议使用签名URL确保安全
- 签名URL有效期建议1小时
```

## 完整实现示例

### Python (FastAPI)

```python
import os
import httpx
import oss2
import subprocess
import uuid
from datetime import datetime

class DigitalHumanProcessor:
    def __init__(self):
        self.minimax_key = os.getenv("MINIMAX_API_KEY")
        self.wuyin_key = os.getenv("WUYIN_API_KEY")
        self.oss_auth = oss2.Auth(
            os.getenv("ALIYUN_OSS_ACCESS_KEY_ID"),
            os.getenv("ALIYUN_OSS_ACCESS_KEY_SECRET")
        )
        self.oss_bucket = oss2.Bucket(
            self.oss_auth,
            os.getenv("ALIYUN_OSS_ENDPOINT"),
            os.getenv("ALIYUN_OSS_BUCKET")
        )
    
    async def process_video(self, video_url: str, text: str, task_id: str):
        """处理数字人视频"""
        temp_audio_path = f"/tmp/{task_id}_audio.wav"
        
        # 1. 提取音频
        subprocess.run([
            "ffmpeg", "-i", video_url,
            "-vn", "-acodec", "pcm_s16le", "-ar", "16000", "-ac", "1",
            temp_audio_path, "-y"
        ], check=True, capture_output=True)
        
        # 2. 上传到MiniMax
        file_id = await self.upload_to_minimax(temp_audio_path)
        
        # 3. 音色克隆
        cloned_audio_url = await self.clone_voice(file_id, text, task_id)
        
        # 4. 合成视频
        video_result = await self.generate_video(video_url, cloned_audio_url)
        
        return video_result
    
    async def upload_to_minimax(self, file_path: str) -> str:
        """上传文件到MiniMax"""
        async with httpx.AsyncClient() as client:
            with open(file_path, 'rb') as f:
                files = {'file': (os.path.basename(file_path), f, 'audio/mpeg')}
                data = {'purpose': 'voice_clone'}
                headers = {'Authorization': f"Bearer {self.minimax_key}"}
                
                response = await client.post(
                    "https://api.minimaxi.com/v1/files/upload",
                    headers=headers, data=data, files=files
                )
                result = response.json()
                return result["file"]["file_id"]
    
    async def clone_voice(self, file_id: str, text: str, voice_id: str) -> str:
        """音色克隆"""
        async with httpx.AsyncClient() as client:
            headers = {
                "Authorization": f"Bearer {self.minimax_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "file_id": file_id,
                "voice_id": f"custom_{voice_id}",
                "text": text,
                "model": "speech-2.8-hd"
            }
            response = await client.post(
                "https://api.minimaxi.com/v1/voice_clone",
                headers=headers, json=payload
            )
            result = response.json()
            return result["demo_audio"]
    
    async def generate_video(self, video_url: str, audio_url: str) -> str:
        """生成数字人视频"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.wuyinkeji.com/api/async/video_digital_humans",
                headers={
                    "Content-Type": "application/json",
                    "Authorization": self.wuyin_key
                },
                json={
                    "videoName": "数字人视频",
                    "videoUrl": video_url,
                    "audioUrl": audio_url
                }
            )
            result = response.json()
            task_id = result["data"]["id"]
            
            # 轮询等待结果（最多30分钟）
            return await self.wait_for_result(task_id)
    
    async def wait_for_result(self, task_id: str, timeout: int = 1800) -> str:
        """轮询查询结果"""
        async with httpx.AsyncClient() as client:
            waited = 0
            while waited < timeout:
                await asyncio.sleep(10)
                waited += 10
                
                response = await client.get(
                    "https://api.wuyinkeji.com/api/async/detail",
                    params={"id": task_id},
                    headers={"Authorization": self.wuyin_key}
                )
                data = response.json()["data"]
                
                if data["status"] == 2:  # 成功
                    return data["result"][0]
                elif data["status"] == 3:  # 失败
                    raise Exception(f"生成失败: {data['message']}")
            
            raise Exception("生成超时")
```

### 前端验证 (TypeScript/React)

```typescript
// 视频时长验证
const validateVideo = async (file: File): Promise<boolean> => {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(video.src);
      
      if (video.duration < 10) {
        alert(`视频太短！需要至少10秒，当前${video.duration.toFixed(1)}秒`);
        resolve(false);
        return;
      }
      
      if (video.duration > 300) {
        alert(`视频太长！不能超过5分钟`);
        resolve(false);
        return;
      }
      
      resolve(true);
    };
    
    video.onerror = () => {
      alert('视频格式不正确');
      resolve(false);
    };
    
    video.src = URL.createObjectURL(file);
  });
};
```

## 环境变量

```env
# MiniMax
MINIMAX_API_KEY=sk-xxx

# 速创API
WUYIN_API_KEY=xxx
WUYIN_API_URL=https://api.wuyinkeji.com

# 阿里云OSS
ALIYUN_OSS_ACCESS_KEY_ID=xxx
ALIYUN_OSS_ACCESS_KEY_SECRET=xxx
ALIYUN_OSS_BUCKET=xxx
ALIYUN_OSS_ENDPOINT=oss-cn-beijing.aliyuncs.com
```

## 注意事项

### 视频要求

- 时长: 10秒 - 5分钟
- 格式: mp4, avi, mov
- 大小: 不超过100MB
- 内容: 需要包含人脸，口型清晰

### 音频要求

- 时长: 至少10秒
- 格式: mp3, m4a, wav
- 内容: 人声清晰，无噪音

### 常见错误

| 错误 | 原因 | 解决方案 |
|------|------|----------|
| voice duration too short | 音频<10秒 | 上传更长的视频 |
| 获取时长失败 | 视频无法访问 | 确保视频URL公网可访问 |
| 请求密钥KEY不正确 | 密钥无效 | 检查WUYIN_API_KEY |
| 签名URL过期 | URL过期 | 使用最新的签名URL |

## 使用场景

### 1. 数字人播报

```python
processor = DigitalHumanProcessor()
result = await processor.process_video(
    video_url="https://example.com/person.mp4",
    text="欢迎观看我们的新节目",
    task_id="task_001"
)
```

### 2. 批量处理

```python
async def batch_process(video_list: list):
    tasks = []
    for i, video_url in enumerate(video_list):
        task_id = f"task_{i}"
        tasks.append(
            processor.process_video(video_url, texts[i], task_id)
        )
    
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return results
```

### 3. 错误重试

```python
async def process_with_retry(video_url: str, text: str, max_retries: int = 3):
    for attempt in range(max_retries):
        try:
            return await processor.process_video(video_url, text)
        except Exception as e:
            if attempt == max_retries - 1:
                raise
            print(f"尝试 {attempt + 1} 失败: {e}")
            await asyncio.sleep(5)
```

## 性能优化

### 1. 并行处理

```python
# 同时处理多个任务
tasks = [
    process_video(url1, text1),
    process_video(url2, text2),
    process_video(url3, text3),
]
results = await asyncio.gather(*tasks)
```

### 2. 缓存策略

- 已克隆的音色voice_id可缓存复用
- OSS签名URL使用后立即失效

### 3. 超时设置

- MiniMax API: 120秒
- 速创API轮询: 30分钟
- 文件上传: 60秒
