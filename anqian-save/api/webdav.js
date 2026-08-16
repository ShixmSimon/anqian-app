/**
 * Vercel Edge Function - WebDAV CORS Proxy
 * 部署到 Vercel 后，浏览器就可以通过这个代理访问坚果云 WebDAV
 * 
 * 使用方法：
 * 1. 在 Vercel 部署此项目
 * 2. 在存钱罐设置中填入：https://你的项目.vercel.app/api/webdav
 * 3. 代理会自动转发请求并添加 CORS 头
 */

export default async function handler(request) {
  // CORS 预检请求处理
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS, PROPFIND',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, Depth',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  try {
    const url = new URL(request.url);
    const targetUrl = url.searchParams.get('url');
    const method = url.searchParams.get('method') || request.method;

    if (!targetUrl) {
      return new Response(JSON.stringify({ error: '缺少 url 参数' }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    // 安全限制：只允许坚果云 WebDAV
    if (!targetUrl.startsWith('https://dav.jianguoyun.com/dav/')) {
      return new Response(JSON.stringify({ error: '只允许访问坚果云 WebDAV' }), {
        status: 403,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    // 转发请求
    const fetchOptions = {
      method: method,
      headers: {},
    };

    // 转发授权头
    const authHeader = request.headers.get('Authorization');
    if (authHeader) {
      fetchOptions.headers['Authorization'] = authHeader;
    }

    // 转发 Depth 头（WebDAV PROPFIND 需要）
    const depthHeader = request.headers.get('Depth');
    if (depthHeader) {
      fetchOptions.headers['Depth'] = depthHeader;
    }

    // 如果有请求体（PUT 请求）
    if (method === 'PUT' && request.body) {
      fetchOptions.body = request.body;
      const contentType = request.headers.get('Content-Type');
      if (contentType) {
        fetchOptions.headers['Content-Type'] = contentType;
      }
    }

    const response = await fetch(targetUrl, fetchOptions);

    // 读取响应体
    let responseBody;
    const contentType = response.headers.get('Content-Type') || '';
    if (contentType.includes('application/json') || contentType.includes('text/') || contentType.includes('application/xml')) {
      responseBody = await response.text();
    } else {
      responseBody = await response.arrayBuffer();
    }

    // 构建响应头
    const responseHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS, PROPFIND',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, Depth',
    };

    // 转发重要的响应头
    for (const [key, value] of response.headers.entries()) {
      if (['content-type', 'content-length', 'etag', 'last-modified'].includes(key.toLowerCase())) {
        responseHeaders[key] = value;
      }
    }

    return new Response(
      responseBody instanceof ArrayBuffer ? responseBody : JSON.stringify(responseBody),
      {
        status: response.status,
        headers: responseHeaders,
      }
    );

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }
}
