const axios = require('axios');

const springClient = axios.create({
  baseURL: process.env.SPRING_API_URL || 'http://localhost:8081/casino/api',
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json'
  }
});

module.exports = springClient;
