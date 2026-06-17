const amqp = require('amqplib');
const env = require('./env');
const logger = require('../utils/logger');

let connection;
let channel;

async function getRabbitChannel() {
  if (channel) return channel;
  connection = await amqp.connect(env.rabbitmqUrl);
  channel = await connection.createChannel();
  await channel.assertExchange(env.rabbitmqExchange, 'topic', { durable: true });
  logger.info('RabbitMQ connected');
  return channel;
}

async function closeRabbit() {
  if (channel) await channel.close();
  if (connection) await connection.close();
  channel = undefined;
  connection = undefined;
}

module.exports = { getRabbitChannel, closeRabbit };
