const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./src/models/db');

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('src/public'));

app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/orders', require('./src/routes/orders'));
app.use('/api/reviews', require('./src/routes/reviews'));

app.get('/', (req, res) => {
  res.send('Repair Service API');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});