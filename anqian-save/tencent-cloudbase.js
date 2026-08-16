// 腾讯云 CloudBase / SCF 云函数版 WebDAV 代理
// 部署方式：创建 Node.js 云函数，把本文件内容粘贴到 index.js，配置 HTTP 触发器

const https = require('https');
const http = require('http');
const { URL } = require('url');

function requestPromise(targetUrl, options, body) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(targetUrl);
    const client = parsed.protocol === 'https:' ? https : http;
    const req = client.request({
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
      path: parsed.pathname + parsed.search,
      method: options.method || 'GET',
      headers: options.headers || {},
    }, (res) => {
      let chunks = Buffer.alloc(0);
      res.on('data', (chunk) => {
        chunks = Buffer.concat([chunks, chunk]);
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: chunks.toString('utf-8'),
        });
      });
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

exports.main = async (event, context) => {
  const method = event.httpMethod || event.method || 'GET';

  // 处理 CORS 预检
  if (method.toUpperCase() === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS, PROPFIND',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Debug',
      },
      body: '',
    };
  }

  const query = event.queryString || event.queryStringParameters || {};
  const targetUrl = query.url;
  const upstreamMethod = (query.method || 'GET').toUpperCase() === 'READ' ? 'GET' : (query.method || 'GET').toUpperCase();

  if (!targetUrl) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: 'Missing url parameter' }),
    };
  }

  const headers = {};
  const reqHeaders = event.headers || {};
  if (reqHeaders.authorization || reqHeaders.Authorization) {
    headers.Authorization = reqHeaders.authorization || reqHeaders.Authorization;
  }
  if (reqHeaders['content-type'] || reqHeaders['Content-Type']) {
    headers['Content-Type'] = reqHeaders['content-type'] || reqHeaders['Content-Type'];
  }

  let body = '';
  if (event.body) {
    body = Buffer.isBuffer(event.body) ? event.body.toString('utf-8') : event.body;
    if (event.isBase64Encoded) {
      body = Buffer.from(body, 'base64').toString('utf-8');
    }
  }

  try {
    const resp = await requestPromise(targetUrl, {
      method: upstreamMethod,
      headers: headers,
    }, (upstreamMethod === 'PUT' || upstreamMethod === 'POST') ? body : undefined);

    const respHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS, PROPFIND',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Debug',
      'X-Proxy-Target': targetUrl,
      'X-Proxy-Method': upstreamMethod,
      'X-Proxy-Status': String(resp.statusCode),
      'Content-Type': resp.headers['content-type'] || 'application/json',
    };

    return {
      statusCode: resp.statusCode,
      headers: respHeaders,
      body: resp.body,
    };
  } catch (e) {
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({ error: e.message || String(e) }),
    };
  }
};
