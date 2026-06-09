import axios, { AxiosError } from 'axios';
import type { AxiosInstance, AxiosResponse } from 'axios';
import { getCsrfToken } from './csrf-token';

/**
 * 后端统一响应包装（与 backend `shared/response/ApiResponse.java` 对应，参见 backend_spec §5.3）。
 */
export interface ApiResponseEnvelope<T> {
  code: string;
  message: string;
  data: T;
}

/**
 * 后端错误响应（与 GlobalExceptionHandler 输出对应，参见 backend_spec §5.4）。
 */
export interface ApiErrorEnvelope {
  code: string;
  message: string;
  detail?: string;
  timestamp?: string;
}

const SUCCESS_CODE = 'SUCCESS';

/**
 * 全局 Axios 实例（跨模块共享）。
 * <p>
 * 配置：
 * - withCredentials: true（自动携带 httpOnly Cookie）
 * - 请求拦截器：写操作自动添加 X-CSRF-TOKEN 请求头
 * - 响应拦截器：自动剥离 ApiResponse 包装，将 response.data 替换为业务负载（data 字段）；
 *   非 SUCCESS 业务码会被转换成 axios error 抛出，附带 ApiErrorEnvelope。
 *   这样所有 service 代码可以继续直接使用 response.data 获取业务负载，无需感知包装。
 */
const apiClient: AxiosInstance = axios.create({
  baseURL: '',
  withCredentials: true,
  timeout: 30000,
});

// 请求拦截器：写操作自动添加 CSRF Token
apiClient.interceptors.request.use((config) => {
  const method = config.method?.toUpperCase();
  if (method === 'POST' || method === 'PATCH' || method === 'PUT' || method === 'DELETE') {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      config.headers['X-CSRF-TOKEN'] = csrfToken;
    }
  }
  return config;
});

// 响应拦截器：剥离 ApiResponse 包装
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const body = response.data;
    if (isApiResponseEnvelope(body)) {
      if (body.code === SUCCESS_CODE) {
        // 用业务负载替换 response.data，让调用方直接拿到 data 字段
        response.data = body.data;
        return response;
      }
      // 业务失败：转换为 axios error
      return Promise.reject(
        new AxiosError(body.message, body.code, response.config, response.request, response),
      );
    }
    // 非包装结构（如二进制下载），原样返回
    return response;
  },
  (error: AxiosError) => {
    // 错误响应也走 ApiErrorEnvelope 结构（来自 GlobalExceptionHandler）
    const data = error.response?.data;
    if (isApiErrorEnvelope(data)) {
      // 把 message 提升到 error.message 便于上层提示
      error.message = data.detail || data.message || error.message;
    }
    return Promise.reject(error);
  },
);

function isApiResponseEnvelope(body: unknown): body is ApiResponseEnvelope<unknown> {
  if (!body || typeof body !== 'object') return false;
  const obj = body as Record<string, unknown>;
  return typeof obj.code === 'string' && typeof obj.message === 'string' && 'data' in obj;
}

function isApiErrorEnvelope(body: unknown): body is ApiErrorEnvelope {
  if (!body || typeof body !== 'object') return false;
  const obj = body as Record<string, unknown>;
  return typeof obj.code === 'string' && typeof obj.message === 'string';
}

export { apiClient };
