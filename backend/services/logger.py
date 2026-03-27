import logging
import json
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict, Any

class APILogger:
    def __init__(self, log_dir: str = "logs"):
        self.log_dir = Path(log_dir)
        self.log_dir.mkdir(exist_ok=True)
        
        # 创建日志文件
        self.today = datetime.now().strftime("%Y%m%d")
        self.api_log_file = self.log_dir / f"api_calls_{self.today}.log"
        self.error_log_file = self.log_dir / f"errors_{self.today}.log"
        
        # 配置API调用日志
        self.api_logger = logging.getLogger("api_calls")
        self.api_logger.setLevel(logging.INFO)
        api_handler = logging.FileHandler(self.api_log_file, encoding='utf-8')
        api_handler.setFormatter(logging.Formatter('%(asctime)s | %(levelname)s | %(message)s'))
        self.api_logger.addHandler(api_handler)
        
        # 配置错误日志
        self.error_logger = logging.getLogger("errors")
        self.error_logger.setLevel(logging.ERROR)
        error_handler = logging.FileHandler(self.error_log_file, encoding='utf-8')
        error_handler.setFormatter(logging.Formatter('%(asctime)s | %(levelname)s | %(message)s'))
        self.error_logger.addHandler(error_handler)
    
    def log_api_call(
        self,
        api_name: str,
        endpoint: str,
        method: str,
        params: Optional[Dict[str, Any]] = None,
        headers: Optional[Dict[str, str]] = None,
        response: Optional[Dict[str, Any]] = None,
        status_code: Optional[int] = None,
        error: Optional[str] = None,
        duration_ms: Optional[float] = None,
        **kwargs
    ):
        """记录API调用"""
        log_data = {
            "api_name": api_name,
            "endpoint": endpoint,
            "method": method,
            "params": params,
            "response": response,
            "status_code": status_code,
            "error": error,
            "duration_ms": duration_ms,
            "timestamp": datetime.now().isoformat(),
            **kwargs
        }
        
        # 脱敏处理（移除敏感信息）
        if headers:
            safe_headers = {k: "***" if "key" in k.lower() or "secret" in k.lower() or "token" in k.lower() else v 
                          for k, v in headers.items()}
            log_data["headers"] = safe_headers
        
        # 如果有错误，记录到错误日志
        if error:
            self.error_logger.error(json.dumps(log_data, ensure_ascii=False))
        else:
            self.api_logger.info(json.dumps(log_data, ensure_ascii=False))
    
    def log_minimax_call(
        self,
        action: str,
        endpoint: str,
        response: Optional[Dict] = None,
        error: Optional[str] = None,
        **kwargs
    ):
        """记录MiniMax API调用"""
        self.log_api_call(
            api_name="MiniMax",
            endpoint=endpoint,
            method="POST",
            response=response,
            error=error,
            **kwargs
        )
    
    def log_wuyin_call(
        self,
        action: str,
        endpoint: str,
        method: str = "POST",
        request_data: Optional[Dict] = None,
        response: Optional[Dict] = None,
        error: Optional[str] = None,
        **kwargs
    ):
        """记录速创API调用"""
        self.log_api_call(
            api_name="速创API",
            endpoint=endpoint,
            method=method,
            params=request_data,
            response=response,
            error=error,
            **kwargs
        )
    
    def log_oss_call(
        self,
        action: str,
        bucket: str,
        key: str,
        response: Optional[Dict] = None,
        error: Optional[str] = None,
        **kwargs
    ):
        """记录OSS操作"""
        self.log_api_call(
            api_name="阿里云OSS",
            endpoint=f"{bucket}/{key}",
            method=action,
            response=response,
            error=error,
            **kwargs
        )
    
    def get_recent_logs(self, lines: int = 100) -> str:
        """获取最近的日志"""
        if self.api_log_file.exists():
            with open(self.api_log_file, 'r', encoding='utf-8') as f:
                all_lines = f.readlines()
                return ''.join(all_lines[-lines:])
        return "暂无日志"
    
    def get_error_logs(self, lines: int = 50) -> str:
        """获取错误日志"""
        if self.error_log_file.exists():
            with open(self.error_log_file, 'r', encoding='utf-8') as f:
                all_lines = f.readlines()
                return ''.join(all_lines[-lines:])
        return "暂无错误日志"

# 全局日志实例
api_logger = APILogger()
