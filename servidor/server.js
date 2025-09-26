// 1. Importações
const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const amqp = require('amqplib');
const cors = require('cors');

// 2. Configurações Iniciais
const app = express();
app.use(cors()); // Permite requisições de outras origens (nossos frontends)
app.use(express.json()); // Permite que o express entenda JSON no corpo das requisições

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Em produção, restrinja para o endereço do seu frontend
    methods: ["GET", "POST"]
  }
});

const PORT = 3001;
const RABBITMQ_URL = 'amqp://guest:guest@localhost:5672'; // URL do seu container RabbitMQ

// Variável para guardar a conexão com o RabbitMQ
let channel;

// --- FUNÇÕES PRINCIPAIS ---

// Função para conectar ao RabbitMQ e preparar o consumidor
async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(RABBITMQ_URL);
    channel = await connection.createChannel();
    
    // Declara a fila onde as atualizações de status serão publicadas
    const queue = 'order_status_updates';
    await channel.assertQueue(queue, { durable: true });

    console.log('✅ Conectado ao RabbitMQ e esperando por mensagens...');

    // Começa a consumir mensagens da fila
    channel.consume(queue, (msg) => {
      if (msg !== null) {
        const update = JSON.parse(msg.content.toString());
        console.log(`[RabbitMQ] Mensagem recebida: Pedido #${update.orderId} - Status: ${update.status}`);
        
        // Emite o evento para os clientes conectados via WebSocket
        io.emit('orderUpdate', update);
        
        channel.ack(msg); // Confirma que a mensagem foi processada
      }
    });

  } catch (error) {
    console.error('❌ Erro ao conectar/consumir do RabbitMQ:', error);
    // Tenta reconectar em 10 segundos
    setTimeout(connectRabbitMQ, 10000);
  }
}

// 3. API Endpoint para o Produtor (Lojista)
app.post('/update-status', async (req, res) => {
  const { orderId, status } = req.body;

  if (!orderId || !status) {
    return res.status(400).send({ message: 'orderId e status são obrigatórios.' });
  }

  try {
    const queue = 'order_status_updates';
    const message = JSON.stringify({ orderId, status });

    // Publica a mensagem na fila do RabbitMQ
    channel.sendToQueue(queue, Buffer.from(message), { persistent: true });
    
    console.log(`[API] Publicada atualização para o pedido #${orderId} no RabbitMQ.`);
    
    res.status(200).send({ message: 'Status do pedido enviado para a fila de processamento.' });

  } catch (error) {
    console.error('❌ Erro ao publicar no RabbitMQ:', error);
    res.status(500).send({ message: 'Falha ao processar a requisição.' });
  }
});

// 4. Lógica do WebSocket (Socket.IO)
io.on('connection', (socket) => {
  console.log(`🔌 Novo cliente conectado: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`🔌 Cliente desconectado: ${socket.id}`);
  });
});


// 5. Inicia o servidor
server.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  // Inicia a conexão com o RabbitMQ
  connectRabbitMQ();
});