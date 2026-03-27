import os
import httpx
import asyncio
from dotenv import load_dotenv

load_dotenv()

async def test_minimax():
    api_key = os.getenv("MINIMAX_API_KEY", "")
    print(f"测试MiniMax API...")
    print(f"API Key: {api_key[:20]}..." if len(api_key) > 20 else f"API Key: {api_key}")
    
    try:
        async with httpx.AsyncClient() as client:
            headers = {"Authorization": f"Bearer {api_key}"}
            
            response = await client.get(
                "https://api.minimaxi.com/v1/models",
                headers=headers,
                timeout=10.0
            )
            
            print(f"响应状态: {response.status_code}")
            print(f"响应内容: {response.text[:300]}")
            
            if response.status_code == 200:
                print("✅ MiniMax API连接成功！")
            else:
                print(f"❌ MiniMax API返回错误: {response.status_code}")
                
    except Exception as e:
        print(f"❌ MiniMax API测试失败: {e}")

async def test_wuyin():
    api_key = os.getenv("WUYIN_API_KEY", "")
    print(f"\n测试速创API...")
    print(f"API Key: {api_key}")
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"https://api.wuyinkeji.com/api/async/result/test",
                params={"key": api_key},
                timeout=10.0
            )
            
            print(f"响应状态: {response.status_code}")
            print(f"响应内容: {response.text[:300]}")
            
    except Exception as e:
        print(f"❌ 速创API测试失败: {e}")

async def main():
    await test_minimax()
    await test_wuyin()

asyncio.run(main())
