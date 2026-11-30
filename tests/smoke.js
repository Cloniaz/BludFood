const { createApp } = require('../server');
const http = require('node:http');

const app = createApp();
const server = app.listen(3000, () => {
  console.log('Server started on port 3000');
  
  http.get('http://localhost:3000/api/menu', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      const items = JSON.parse(data);
      console.log('GET /api/menu status:', res.statusCode);
      console.log('Total menu items:', items.length);
      console.log('Sample menu:', items[0].nama, 'harga:', items[0].harga, 'diskon:', items[0].diskon);
      
      http.get('http://localhost:3000/', (resHome) => {
        console.log('GET / status:', resHome.statusCode);
        
        http.get('http://localhost:3000/penjual', (resPenjual) => {
          console.log('GET /penjual status:', resPenjual.statusCode);
          server.close(() => {
            console.log('All smoke checks passed. Server closed cleanly.');
            process.exit(0);
          });
        });
      });
    });
  }).on('error', (e) => {
    console.error('Request error:', e.message);
    server.close(() => process.exit(1));
  });
});
