export default {
  async fetch(request) {
    // CORS 预检请求处理
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS, PROPFIND',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Debug',
        }
      });
    }

    const url = new URL(request.url);
    const targetUrl = url.searchParams.get('url');
    const method = url.searchParams.get('method') || 'GET';

    if (!targetUrl) {
      return new Response(JSON.stringify({ error: 'Missing url parameter' }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    const authHeader = request.headers.get('Authorization');
    const contentType = request.headers.get('Content-Type') || '';
    const headers = {};
    if (authHeader) headers['Authorization'] = authHeader;
    if (contentType) headers['Content-Type'] = contentType;

    try {
      const upstreamMethod = method === 'READ' ? 'GET' : method;
      const fetchOptions = {
        method: upstreamMethod,
        headers: headers,
      };

      // 读取请求体并原样转发（确保 Content-Length 正确）
      let bodyText = '';
      if (request.body && (request.method === 'PUT' || request.method === 'POST')) {
        bodyText = await request.text();
        fetchOptions.body = bodyText;
      }

      const resp = await fetch(targetUrl, fetchOptions);

      const respHeaders = new Headers();
      respHeaders.set('Access-Control-Allow-Origin', '*');
      respHeaders.set('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS, PROPFIND');
      respHeaders.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Debug');
      respHeaders.set('X-Proxy-Target', targetUrl);
      respHeaders.set('X-Proxy-Method', upstreamMethod);
      respHeaders.set('X-Proxy-Status', resp.status.toString());

      const respText = await resp.text();
      respHeaders.set('Content-Type', resp.headers.get('Content-Type') || 'application/json');
      respHeaders.set('Content-Length', respText.length.toString());

      return new Response(respText, {
        status: resp.status,
        headers: respHeaders
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }
  }
}
