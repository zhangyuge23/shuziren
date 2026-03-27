import OSS from 'ali-oss';

let client: OSS | null = null;

export const initOSSClient = () => {
  if (typeof window === 'undefined') {
    console.warn('OSS client can only be initialized in browser');
    return null;
  }

  const enabled = process.env.NEXT_PUBLIC_OSS_ENABLED === 'true';
  if (!enabled) {
    console.warn('OSS client not initialized: NEXT_PUBLIC_OSS_ENABLED is not set');
    return null;
  }

  if (client) return client;

  const region = process.env.NEXT_PUBLIC_OSS_REGION || process.env.ALIYUN_OSS_REGION || 'oss-cn-beijing';
  const accessKeyId = process.env.NEXT_PUBLIC_OSS_ACCESS_KEY_ID || process.env.ALIYUN_OSS_ACCESS_KEY_ID || '';
  const accessKeySecret = process.env.NEXT_PUBLIC_OSS_ACCESS_KEY_SECRET || process.env.ALIYUN_OSS_ACCESS_KEY_SECRET || '';
  const bucket = process.env.NEXT_PUBLIC_OSS_BUCKET || process.env.ALIYUN_OSS_BUCKET || '';
  const endpoint = process.env.NEXT_PUBLIC_OSS_ENDPOINT || process.env.ALIYUN_OSS_ENDPOINT || '';

  console.log('Initializing OSS client with:', {
    region,
    bucket,
    endpoint: endpoint ? 'configured' : 'using default'
  });

  client = new OSS({
    region,
    accessKeyId,
    accessKeySecret,
    bucket,
    endpoint,
  });

  return client;
};

export const uploadToOSS = async (
  file: File | Blob,
  filename: string,
  onProgress?: (progress: number) => void
): Promise<string> => {
  const ossClient = initOSSClient();
  
  if (!ossClient) {
    throw new Error('OSS client not initialized');
  }

  const fileBuffer = await file.arrayBuffer();
  
  try {
    const result = await ossClient.put(`videos/${filename}`, fileBuffer, {
      progress: onProgress ? (p: number) => onProgress(p * 100) : undefined,
    });

    return result.url;
  } catch (error) {
    console.error('OSS upload error:', error);
    throw new Error(`文件上传失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
};

export const deleteFromOSS = async (filename: string): Promise<void> => {
  const ossClient = initOSSClient();
  
  if (!ossClient) {
    throw new Error('OSS client not initialized');
  }

  try {
    await ossClient.delete(`videos/${filename}`);
  } catch (error) {
    console.error('OSS delete error:', error);
    throw new Error(`文件删除失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
};

export const getOSSFileUrl = (filename: string): string => {
  const ossClient = initOSSClient();
  
  if (!ossClient) {
    return '';
  }

  return ossClient.generateObjectUrl(`videos/${filename}`);
};
