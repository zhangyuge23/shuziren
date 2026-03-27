# 数字人API快速参考

## MiniMax API

### 文件上传
```bash
curl -X POST https://api.minimaxi.com/v1/files/upload \
  -H "Authorization: Bearer $MINIMAX_API_KEY" \
  -F "purpose=voice_clone" \
  -F "file=@audio.mp3"
```

### 音色克隆
```bash
curl -X POST https://api.minimaxi.com/v1/voice_clone \
  -H "Authorization: Bearer $MINIMAX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "file_id": "file_xxx",
    "voice_id": "my_voice",
    "text": "参考文本",
    "model": "speech-2.8-hd"
  }'
```

## 速创API

### 提交任务
```bash
curl -X POST https://api.wuyinkeji.com/api/async/video_digital_humans \
  -H "Content-Type: application/json" \
  -H "Authorization: $WUYIN_API_KEY" \
  -d '{
    "videoName": "视频",
    "videoUrl": "https://...",
    "audioUrl": "https://..."
  }'
```

### 查询结果
```bash
curl "https://api.wuyinkeji.com/api/async/detail?id=video_xxx" \
  -H "Authorization: $WUYIN_API_KEY"
```

## 阿里云OSS

### Python上传
```python
import oss2
auth = oss2.Auth(KEY_ID, KEY_SECRET)
bucket = oss2.Bucket(auth, ENDPOINT, BUCKET_NAME)
result = bucket.put_object('path/file.mp4', data)
url = bucket.sign_url('GET', 'path/file.mp4', 3600)  # 签名URL
```

## 快速检查

```bash
# 检查视频时长
ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 video.mp4

# 提取音频
ffmpeg -i video.mp4 -vn -acodec pcm_s16le -ar 16000 -ac 1 audio.wav
```

## 常见问题

- 音频太短？→ 需要≥10秒
- 视频无法访问？→ 使用签名URL
- API超时？→ 速创API可能需要30分钟
