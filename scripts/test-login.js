const http = require('http');
const querystring = require('querystring');
const postData = querystring.stringify({ username: 'kepala_lab', password: 'password123' });
const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'Content-Length': Buffer.byteLength(postData)
  }
};
const req = http.request(options, res => {
  console.log('login status', res.statusCode);
  console.log('headers', res.headers);
  const cookie = res.headers['set-cookie'];
  console.log('cookie', cookie && cookie.map(c => c.split(';')[0]));
  res.resume();
  res.on('end', () => {
    if (!cookie) return console.error('No cookie');
    const opts2 = {
      hostname: 'localhost',
      port: 3000,
      path: '/kepala-lab/procurements/create',
      method: 'GET',
      headers: { Cookie: cookie.map(c => c.split(';')[0]).join('; ') }
    };
    http.get(opts2, res2 => {
      console.log('create page status', res2.statusCode);
      let body = '';
      res2.on('data', d => body += d.toString());
      res2.on('end', () => {
        console.log('body len', body.length);
        console.log(body.slice(0, 200));
      });
    }).on('error', e => console.error('err2', e.message));
  });
});
req.on('error', e => console.error('err', e.message));
req.write(postData);
req.end();
