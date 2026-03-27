import os
import tempfile
import httpx
from typing import Optional
from pathlib import Path

class AudioProcessor:
    def __init__(self):
        self.temp_dir = tempfile.mkdtemp()
    
    async def separate_audio(self, video_url: str) -> str:
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "http://localhost:8001/separate",
                    json={"video_url": video_url},
                    timeout=120.0
                )
                response.raise_for_status()
                result = response.json()
                
                if not result.get("success"):
                    raise Exception(f"音频分离服务返回失败: {result.get('error', '未知错误')}")
                
                return result["audio_url"]
        except httpx.HTTPError as e:
            raise Exception(f"音频分离服务连接失败: {str(e)}")
        except Exception as e:
            raise Exception(f"音频分离失败: {str(e)}")
    
    def __del__(self):
        import shutil
        if os.path.exists(self.temp_dir):
            shutil.rmtree(self.temp_dir)
