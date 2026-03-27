import os
import oss2
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

class OSSClient:
    def __init__(self):
        self._bucket = None
        self._init_bucket()
    
    def _init_bucket(self):
        access_key_id = os.getenv("ALIYUN_OSS_ACCESS_KEY_ID", "")
        access_key_secret = os.getenv("ALIYUN_OSS_ACCESS_KEY_SECRET", "")
        bucket_name = os.getenv("ALIYUN_OSS_BUCKET", "")
        endpoint = os.getenv("ALIYUN_OSS_ENDPOINT", "oss-cn-beijing.aliyuncs.com")
        
        if access_key_id and access_key_secret and bucket_name:
            auth = oss2.Auth(access_key_id, access_key_secret)
            self._bucket = oss2.Bucket(auth, endpoint, bucket_name)
            self._bucket_name = bucket_name
            self._endpoint = endpoint
            print(f"OSS客户端初始化成功: {bucket_name}")
        else:
            print("警告: OSS凭证未配置")
            self._bucket = None
    
    @property
    def bucket(self):
        if not self._bucket:
            self._init_bucket()
        return self._bucket
    
    async def upload_file(self, remote_path: str, contents: bytes) -> str:
        if not self.bucket:
            raise Exception("OSS未配置，请检查环境变量")
        
        try:
            result = self.bucket.put_object(remote_path, contents)
            if result.status == 200:
                url = self.bucket.sign_url('GET', remote_path, 3600)
                return url
            else:
                raise Exception(f"上传失败，状态码: {result.status}")
        except Exception as e:
            print(f"OSS上传失败: {e}")
            raise e
    
    async def upload_video(self, video_url: str) -> str:
        if not self.bucket:
            print("OSS未配置，返回原URL")
            return video_url
        
        try:
            video_name = video_url.split('/')[-1]
            remote_path = f"videos/{video_name}"
            
            exists = self.bucket.object_exists(remote_path)
            if exists:
                return f"https://{self._bucket_name}.{self._endpoint}/{remote_path}"
            
            return video_url
            
        except Exception as e:
            print(f"OSS上传检查失败: {e}")
            return video_url
    
    async def download_file(self, remote_path: str, local_path: str) -> bool:
        if not self.bucket:
            return False
        
        try:
            self.bucket.get_object_to_file(remote_path, local_path)
            return True
        except Exception as e:
            print(f"OSS下载失败: {e}")
            return False
    
    async def delete_file(self, remote_path: str) -> bool:
        if not self.bucket:
            return False
        
        try:
            self.bucket.delete_object(remote_path)
            return True
        except Exception as e:
            print(f"OSS删除失败: {e}")
            return False
