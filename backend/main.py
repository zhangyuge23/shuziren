from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import uuid
import asyncio
import os
from services.audio_processor import AudioProcessor
from services.minimax_client import MiniMaxClient
from services.wuyin_client import WuYinClient
from services.oss_client import OSSClient
from services.logger import api_logger

app = FastAPI(title="数字人视频生成平台", version="1.0.0")

oss_client = OSSClient()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Task(BaseModel):
    id: str
    name: str
    status: str
    videoUrl: Optional[str] = None
    thumbnailUrl: Optional[str] = None
    originalAudioUrl: Optional[str] = None
    clonedAudioUrl: Optional[str] = None
    generatedVideoUrl: Optional[str] = None
    text: str
    videoDuration: Optional[float] = None
    videoSize: Optional[int] = None
    estimatedTime: Optional[float] = None
    processingTime: Optional[float] = None
    progress: int = 0
    currentStep: Optional[str] = None
    error: Optional[str] = None
    createdAt: datetime
    updatedAt: datetime

class TaskCreateRequest(BaseModel):
    name: str
    text: str
    videoUrl: Optional[str] = None
    thumbnailUrl: Optional[str] = None
    videoDuration: Optional[float] = None
    videoSize: Optional[int] = None
    estimatedTime: Optional[int] = None
    settings: Optional[dict] = None

class TaskUpdateRequest(BaseModel):
    name: Optional[str] = None
    text: Optional[str] = None
    videoUrl: Optional[str] = None
    thumbnailUrl: Optional[str] = None
    videoDuration: Optional[float] = None
    videoSize: Optional[int] = None
    settings: Optional[dict] = None

class TaskResponse(BaseModel):
    task: Optional[Task] = None
    tasks: List[Task] = []

class ProcessRequest(BaseModel):
    taskId: str
    videoUrl: str

class AudioSeparationRequest(BaseModel):
    taskId: str
    videoUrl: str

class VoiceCloneRequest(BaseModel):
    taskId: str
    audioUrl: str
    text: str

class VideoGenerationRequest(BaseModel):
    taskId: str
    videoUrl: str
    audioUrl: str

tasks_db = {}
processing_queue = asyncio.Queue()
audio_processor = AudioProcessor()
minimax_client = MiniMaxClient()
wuyin_client = WuYinClient()
oss_client = OSSClient()

@app.get("/")
async def root():
    return {"message": "数字人视频生成平台 API", "version": "1.0.0"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.get("/tasks", response_model=TaskResponse)
async def get_tasks():
    tasks = list(tasks_db.values())
    return {"tasks": tasks, "task": tasks[0] if tasks else None}

@app.post("/tasks", response_model=Task)
async def create_task(request: TaskCreateRequest):
    task_id = str(uuid.uuid4())
    task = Task(
        id=task_id,
        name=request.name,
        status="pending",
        text=request.text,
        videoUrl=request.videoUrl,
        thumbnailUrl=request.thumbnailUrl,
        videoDuration=request.videoDuration,
        videoSize=request.videoSize,
        estimatedTime=request.estimatedTime,
        progress=0,
        createdAt=datetime.now(),
        updatedAt=datetime.now()
    )
    tasks_db[task_id] = task
    
    if request.videoUrl:
        asyncio.create_task(process_task(task_id))
    
    return task

@app.put("/tasks/{task_id}", response_model=Task)
async def update_task(task_id: str, request: TaskUpdateRequest):
    if task_id not in tasks_db:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    task = tasks_db[task_id]
    
    if request.name is not None:
        task.name = request.name
    if request.text is not None:
        task.text = request.text
    if request.videoUrl is not None:
        task.videoUrl = request.videoUrl
    if request.settings is not None:
        task.settings = request.settings
    
    task.updatedAt = datetime.now()
    
    return task

@app.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    if task_id not in tasks_db:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    del tasks_db[task_id]
    return {"message": "任务删除成功"}

@app.post("/tasks/{task_id}/retry")
async def retry_task(task_id: str):
    if task_id not in tasks_db:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    task = tasks_db[task_id]
    if task.status != "failed":
        raise HTTPException(status_code=400, detail="只能重试失败的任务")
    
    task.status = "pending"
    task.progress = 0
    task.error = None
    task.updatedAt = datetime.now()
    
    asyncio.create_task(process_task(task_id))
    
    return {"message": "任务重试成功"}

async def process_task(task_id: str):
    if task_id not in tasks_db:
        return
    
    task = tasks_db[task_id]
    process_start_time = datetime.now()
    
    try:
        task.status = "processing"
        task.currentStep = "video_upload"
        task.progress = 10
        task.updatedAt = datetime.now()
        
        if not task.videoUrl:
            raise ValueError("视频URL不存在")
        
        video_file_id = uuid.uuid4().hex[:8]
        
        task.currentStep = "audio_extraction"
        task.progress = 20
        task.updatedAt = datetime.now()
        
        import subprocess
        import tempfile
        temp_video_path = f"/tmp/{video_file_id}_input.mp4"
        temp_audio_path = f"/tmp/{video_file_id}_audio.wav"
        
        subprocess.run([
            "ffmpeg", "-i", task.videoUrl,
            "-vn", "-acodec", "pcm_s16le", "-ar", "16000", "-ac", "1",
            temp_audio_path, "-y"
        ], check=True, capture_output=True)
        
        result = subprocess.run([
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", temp_audio_path
        ], capture_output=True, text=True)
        
        audio_duration = float(result.stdout.strip())
        print(f"提取的音频时长: {audio_duration:.2f} 秒")
        
        if audio_duration < 10:
            raise Exception(f"视频时长太短！MiniMax音色克隆需要至少10秒的音频，当前仅{audio_duration:.1f}秒。请上传更长的视频。")
        
        task.originalAudioUrl = f"file://{temp_audio_path}"
        
        task.currentStep = "voice_clone"
        task.progress = 40
        task.updatedAt = datetime.now()
        
        audio_file_id = await minimax_client.upload_file(temp_audio_path, "voice_clone")
        voice_id = f"custom_voice_{video_file_id}"
        
        cloned_audio_url = await minimax_client.clone_voice(audio_file_id, task.text, voice_id)
        task.clonedAudioUrl = cloned_audio_url
        
        task.currentStep = "video_synthesis"
        task.progress = 80
        task.updatedAt = datetime.now()
        
        generated_video_url = await wuyin_client.generate_video(
            task.videoUrl, 
            cloned_audio_url,
            task.name
        )
        task.generatedVideoUrl = generated_video_url
        
        processing_time = (datetime.now() - process_start_time).total_seconds()
        estimated_time = max(int(audio_duration * 2), 300)
        
        task.processingTime = processing_time
        task.estimatedTime = estimated_time
        task.status = "completed"
        task.progress = 100
        task.currentStep = None
        task.updatedAt = datetime.now()
        
        print(f"任务完成! 预估时间: {estimated_time}秒, 实际耗时: {processing_time:.1f}秒")
        
        if os.path.exists(temp_video_path):
            os.remove(temp_video_path)
        if os.path.exists(temp_audio_path):
            os.remove(temp_audio_path)
        
    except subprocess.CalledProcessError as e:
        task.status = "failed"
        task.error = f"音频提取失败: {e.stderr.decode() if e.stderr else str(e)}"
        task.updatedAt = datetime.now()
    except Exception as e:
        task.status = "failed"
        task.error = str(e)
        task.updatedAt = datetime.now()

@app.post("/upload-video")
async def upload_video(request: ProcessRequest):
    try:
        video_url = await oss_client.upload_video(request.videoUrl)
        return {"success": True, "videoUrl": video_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/separate-audio")
async def separate_audio(request: AudioSeparationRequest):
    try:
        audio_url = await audio_processor.separate_audio(request.videoUrl)
        return {"success": True, "audioUrl": audio_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/clone-voice")
async def clone_voice(request: VoiceCloneRequest):
    try:
        audio_url = await minimax_client.clone_voice(request.audioUrl, request.text)
        return {"success": True, "audioUrl": audio_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate-video")
async def generate_video(request: VideoGenerationRequest):
    try:
        video_url = await wuyin_client.generate_video(
            request.videoUrl,
            request.audioUrl
        )
        return {"success": True, "videoUrl": video_url}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        file_id = uuid.uuid4().hex[:8]
        filename = f"videos/{file_id}_{file.filename}"
        
        video_url = await oss_client.upload_file(filename, contents)
        
        # 提取视频第一帧
        thumbnail_url = None
        try:
            import subprocess
            import tempfile
            
            # 保存视频到临时文件
            temp_video_path = f"/tmp/{file_id}_input.mp4"
            temp_thumbnail_path = f"/tmp/{file_id}_thumbnail.jpg"
            
            with open(temp_video_path, 'wb') as f:
                f.write(contents)
            
            # 使用ffmpeg提取第一帧
            subprocess.run([
                "ffmpeg", "-i", temp_video_path,
                "-vframes", "1",
                "-q:v", "2",
                temp_thumbnail_path,
                "-y"
            ], check=True, capture_output=True)
            
            # 上传缩略图到OSS
            with open(temp_thumbnail_path, 'rb') as f:
                thumbnail_data = f.read()
            
            thumbnail_filename = f"thumbnails/{file_id}_thumbnail.jpg"
            thumbnail_url = await oss_client.upload_file(thumbnail_filename, thumbnail_data)
            
            # 清理临时文件
            os.remove(temp_video_path)
            os.remove(temp_thumbnail_path)
            
        except Exception as thumb_error:
            print(f"提取视频缩略图失败: {thumb_error}")
        
        return {
            "success": True,
            "videoUrl": video_url,
            "filename": filename,
            "thumbnailUrl": thumbnail_url
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"文件上传失败: {str(e)}")

@app.post("/upload-thumbnail")
async def upload_thumbnail(thumbnail: str):
    """接收base64格式的缩略图"""
    try:
        # base64格式: data:image/jpeg;base64,/9j/4AAQ...
        if not thumbnail.startswith('data:'):
            raise HTTPException(status_code=400, detail="缩略图格式错误")
        
        # 提取base64数据
        import base64
        header, data = thumbnail.split(',', 1)
        file_id = uuid.uuid4().hex[:8]
        filename = f"thumbnails/{file_id}_thumbnail.jpg"
        
        # 解码并上传
        file_data = base64.b64decode(data)
        thumbnail_url = await oss_client.upload_file(filename, file_data)
        
        return {
            "success": True,
            "thumbnailUrl": thumbnail_url
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"缩略图上传失败: {str(e)}")

@app.get("/logs")
async def get_logs(lines: int = 100):
    """获取最近的API调用日志"""
    return {"logs": api_logger.get_recent_logs(lines)}

@app.get("/logs/errors")
async def get_error_logs(lines: int = 50):
    """获取最近的错误日志"""
    return {"logs": api_logger.get_error_logs(lines)}
