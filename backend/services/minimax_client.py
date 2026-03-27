import os
import httpx
import time
from typing import Optional
from .logger import api_logger

class MiniMaxClient:
    def __init__(self):
        self.api_key = os.getenv("MINIMAX_API_KEY", "")
        self.base_url = "https://api.minimaxi.com/v1"
        
        if not self.api_key:
            raise Exception("MiniMax API密钥未配置，请检查MINIMAX_API_KEY环境变量")
    
    async def upload_file(self, file_path: str, purpose: str = "voice_clone") -> str:
        start_time = time.time()
        try:
            with open(file_path, 'rb') as f:
                files = {'file': (os.path.basename(file_path), f, 'audio/mpeg')}
                data = {'purpose': purpose}
                headers = {'Authorization': f"Bearer {self.api_key}"}
                
                async with httpx.AsyncClient() as client:
                    response = await client.post(
                        f"{self.base_url}/files/upload",
                        headers=headers,
                        data=data,
                        files=files,
                        timeout=60.0
                    )
                    response.raise_for_status()
                    result = response.json()
                    
                    duration_ms = (time.time() - start_time) * 1000
                    
                    api_logger.log_minimax_call(
                        action="文件上传",
                        endpoint="/v1/files/upload",
                        response=result,
                        status_code=response.status_code,
                        duration_ms=duration_ms,
                        file_path=file_path,
                        purpose=purpose
                    )
                    
                    file_id = result.get("file", {}).get("file_id")
                    if not file_id:
                        raise Exception(f"上传文件失败，未获取到file_id: {result}")
                    
                    return file_id
                    
        except httpx.HTTPError as e:
            duration_ms = (time.time() - start_time) * 1000
            api_logger.log_minimax_call(
                action="文件上传",
                endpoint="/v1/files/upload",
                error=str(e),
                duration_ms=duration_ms,
                file_path=file_path,
                purpose=purpose
            )
            raise Exception(f"MiniMax文件上传失败: {str(e)}")
        except Exception as e:
            duration_ms = (time.time() - start_time) * 1000
            api_logger.log_minimax_call(
                action="文件上传",
                endpoint="/v1/files/upload",
                error=str(e),
                duration_ms=duration_ms,
                file_path=file_path,
                purpose=purpose
            )
            raise Exception(f"MiniMax文件上传异常: {str(e)}")
    
    async def clone_voice(self, audio_url: str, text: str, voice_id: str) -> str:
        start_time = time.time()
        try:
            async with httpx.AsyncClient() as client:
                headers = {
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                }
                
                payload = {
                    "file_id": audio_url,
                    "voice_id": voice_id,
                    "text": text,
                    "model": "speech-2.8-hd"
                }
                
                response = await client.post(
                    f"{self.base_url}/voice_clone",
                    headers=headers,
                    json=payload,
                    timeout=120.0
                )
                response.raise_for_status()
                result = response.json()
                
                duration_ms = (time.time() - start_time) * 1000
                
                api_logger.log_minimax_call(
                    action="音色克隆",
                    endpoint="/v1/voice_clone",
                    response=result,
                    status_code=response.status_code,
                    duration_ms=duration_ms,
                    file_id=audio_url,
                    voice_id=voice_id,
                    text_length=len(text)
                )
                
                base_resp = result.get("base_resp", {})
                if base_resp.get("status_code") != 0:
                    raise Exception(f"MiniMax音色克隆API错误: {base_resp.get('status_msg', '未知错误')}")
                
                demo_audio = result.get("demo_audio")
                if not demo_audio:
                    raise Exception(f"音色克隆失败，未获取到demo_audio: {result}")
                
                return demo_audio
                
        except httpx.HTTPError as e:
            duration_ms = (time.time() - start_time) * 1000
            api_logger.log_minimax_call(
                action="音色克隆",
                endpoint="/v1/voice_clone",
                error=str(e),
                duration_ms=duration_ms,
                file_id=audio_url,
                voice_id=voice_id
            )
            raise Exception(f"MiniMax音色克隆API调用失败: {str(e)}")
        except Exception as e:
            duration_ms = (time.time() - start_time) * 1000
            api_logger.log_minimax_call(
                action="音色克隆",
                endpoint="/v1/voice_clone",
                error=str(e),
                duration_ms=duration_ms,
                file_id=audio_url,
                voice_id=voice_id
            )
            raise Exception(f"MiniMax音色克隆失败: {str(e)}")
    
    async def text_to_speech(self, text: str, voice_id: str, output_path: str) -> str:
        start_time = time.time()
        try:
            async with httpx.AsyncClient() as client:
                headers = {
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                }
                
                payload = {
                    "model": "speech-02-hd",
                    "text": text,
                    "stream": False,
                    "voice_setting": {
                        "voice_id": voice_id
                    },
                    "audio_setting": {
                        "sample_rate": 32000,
                        "bitrate": 128000,
                        "format": "mp3"
                    }
                }
                
                response = await client.post(
                    f"{self.base_url}/t2a_v2",
                    headers=headers,
                    json=payload,
                    timeout=120.0
                )
                response.raise_for_status()
                result = response.json()
                
                duration_ms = (time.time() - start_time) * 1000
                
                api_logger.log_minimax_call(
                    action="TTS生成",
                    endpoint="/v1/t2a_v2",
                    response=result,
                    status_code=response.status_code,
                    duration_ms=duration_ms,
                    voice_id=voice_id,
                    text_length=len(text)
                )
                
                audio_url = result.get("data", {}).get("audio_file", {}).get("audio_url")
                if not audio_url:
                    raise Exception(f"TTS生成失败，未获取到音频URL: {result}")
                
                return audio_url
                
        except httpx.HTTPError as e:
            duration_ms = (time.time() - start_time) * 1000
            api_logger.log_minimax_call(
                action="TTS生成",
                endpoint="/v1/t2a_v2",
                error=str(e),
                duration_ms=duration_ms,
                voice_id=voice_id
            )
            raise Exception(f"MiniMax TTS API调用失败: {str(e)}")
        except Exception as e:
            duration_ms = (time.time() - start_time) * 1000
            api_logger.log_minimax_call(
                action="TTS生成",
                endpoint="/v1/t2a_v2",
                error=str(e),
                duration_ms=duration_ms,
                voice_id=voice_id
            )
            raise Exception(f"MiniMax TTS生成失败: {str(e)}")
