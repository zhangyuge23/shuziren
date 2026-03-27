from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import tempfile
import os
import httpx
from pathlib import Path

app = FastAPI(title="音频分离服务", version="1.0.0")

class SeparationRequest(BaseModel):
    video_url: str

class SeparationResponse(BaseModel):
    success: bool
    audio_url: str
    error: str = ""

@app.post("/separate")
async def separate_audio(request: SeparationRequest):
    try:
        temp_dir = tempfile.mkdtemp()
        video_path = os.path.join(temp_dir, "input.mp4")
        output_path = os.path.join(temp_dir, "vocals.wav")
        
        async with httpx.AsyncClient() as client:
            response = await client.get(request.video_url, timeout=60.0)
            response.raise_for_status()
            
            with open(video_path, "wb") as f:
                f.write(response.content)
        
        os.system(f"spleeter separate -i {video_path} -o {temp_dir} -p spleeter:2stems")
        
        vocals_path = os.path.join(temp_dir, "vocals", "vocals.wav")
        if not os.path.exists(vocals_path):
            raise Exception("音频分离失败")
        
        import shutil
        shutil.copy(vocals_path, output_path)
        
        audio_url = f"file://{output_path}"
        
        return {
            "success": True,
            "audio_url": audio_url
        }
        
    except Exception as e:
        return {
            "success": False,
            "audio_url": "",
            "error": str(e)
        }

@app.get("/health")
async def health():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
