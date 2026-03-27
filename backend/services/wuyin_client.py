import os
import httpx
import time
from .logger import api_logger

class WuYinClient:
    def __init__(self):
        self.api_key = os.getenv("WUYIN_API_KEY", "")
        self.api_url = os.getenv("WUYIN_API_URL", "https://api.wuyinkeji.com")
        
        if not self.api_key:
            raise Exception("速创API密钥未配置，请检查WUYIN_API_KEY环境变量")
    
    async def generate_video(
        self, 
        video_url: str, 
        audio_url: str,
        name: str = "数字人视频"
    ) -> str:
        start_time = time.time()
        try:
            request_data = {
                "videoName": name,
                "videoUrl": video_url,
                "audioUrl": audio_url
            }
            
            api_logger.log_wuyin_call(
                action="提交任务",
                endpoint="/api/async/video_digital_humans",
                method="POST",
                request_data=request_data,
                video_url=video_url,
                audio_url=audio_url
            )
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.api_url}/api/async/video_digital_humans",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": self.api_key
                    },
                    json=request_data,
                    timeout=120.0
                )
                response.raise_for_status()
                result = response.json()
                
                duration_ms = (time.time() - start_time) * 1000
                
                api_logger.log_wuyin_call(
                    action="提交任务",
                    endpoint="/api/async/video_digital_humans",
                    method="POST",
                    response=result,
                    status_code=response.status_code,
                    duration_ms=duration_ms,
                    video_url=video_url,
                    audio_url=audio_url
                )
                
                if result.get("code") != 200:
                    raise Exception(f"速创API返回错误: {result.get('msg', '未知错误')}")
                
                task_id = result.get("data", {}).get("id")
                if not task_id:
                    raise Exception(f"速创API未返回任务ID: {result}")
                
                video_url_result = await self._wait_for_result(task_id, video_url, audio_url)
                return video_url_result
                
        except httpx.HTTPError as e:
            duration_ms = (time.time() - start_time) * 1000
            api_logger.log_wuyin_call(
                action="提交任务",
                endpoint="/api/async/video_digital_humans",
                method="POST",
                error=str(e),
                duration_ms=duration_ms,
                video_url=video_url,
                audio_url=audio_url
            )
            raise Exception(f"速创API调用失败: {str(e)}")
        except Exception as e:
            duration_ms = (time.time() - start_time) * 1000
            api_logger.log_wuyin_call(
                action="提交任务",
                endpoint="/api/async/video_digital_humans",
                method="POST",
                error=str(e),
                duration_ms=duration_ms,
                video_url=video_url,
                audio_url=audio_url
            )
            raise Exception(f"速创API视频生成失败: {str(e)}")
    
    async def _wait_for_result(self, task_id: str, video_url: str, audio_url: str, max_wait: int = 1800) -> str:
        import asyncio
        waited = 0
        
        async with httpx.AsyncClient() as client:
            while waited < max_wait:
                await asyncio.sleep(10)
                waited += 10
                
                try:
                    start_query = time.time()
                    response = await client.get(
                        f"{self.api_url}/api/async/detail",
                        params={"id": task_id},
                        headers={"Authorization": self.api_key},
                        timeout=10.0
                    )
                    result = response.json()
                    query_duration = (time.time() - start_query) * 1000
                    
                    api_logger.log_wuyin_call(
                        action="查询结果",
                        endpoint="/api/async/detail",
                        method="GET",
                        response=result,
                        status_code=response.status_code,
                        duration_ms=query_duration,
                        task_id=task_id,
                        waited_seconds=waited
                    )
                    
                    if result.get("code") == 200:
                        data = result.get("data", {})
                        status = data.get("status")
                        
                        if status == 0:
                            print(f"速创API任务初始化中... 已等待 {waited} 秒")
                        elif status == 1:
                            print(f"速创API任务处理中... 已等待 {waited} 秒")
                        elif status == 2:
                            video_url_result = data.get("video_url")
                            if not video_url_result:
                                result_list = data.get("result", [])
                                if result_list and len(result_list) > 0:
                                    video_url_result = result_list[0]
                                else:
                                    raise Exception(f"速创API完成但未返回视频URL: {data}")
                            return video_url_result
                        elif status == 3:
                            raise Exception(f"速创API任务失败: {data.get('message', '未知错误')}")
                
                except httpx.HTTPError as e:
                    print(f"查询速创API结果失败: {e}")
                    continue
                except Exception as e:
                    if "API" in str(e) or "失败" in str(e) or "URL" in str(e):
                        raise e
                    print(f"查询结果异常: {e}")
                    continue
        
        raise Exception("速创API视频生成超时")
