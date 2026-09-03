const app = require('./app');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 3000;

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

app.listen(PORT, () => {
  logger.info(`AEGIS Backend running on port ${PORT}`);
});
