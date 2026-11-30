const express = require('express');
const path = require('node:path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from root directory
app.use(express.static(path.join(__dirname)));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/penjual', (req, res) => {
  res.sendFile(path.join(__dirname, 'penjual.html'));
});

app.get('{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`BludFood running at http://localhost:${PORT}`);
  });
}

module.exports = app;
