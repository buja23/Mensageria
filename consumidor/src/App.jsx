// consumidor/src/App.jsx

import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import './App.css';

// 1. Conecta ao servidor backend que está rodando na porta 3001
const socket = io('http://localhost:3001');

function App() {
  // 2. Estado para armazenar os pedidos e seus status
  // Usaremos um objeto onde a chave é o orderId e o valor é o status
  const [orders, setOrders] = useState({});

  // 3. useEffect para lidar com a lógica de conexão e eventos do socket
  useEffect(() => {
    // Função para lidar com a conexão bem-sucedida
    socket.on('connect', () => {
      console.log(`✅ Conectado ao servidor WebSocket com ID: ${socket.id}`);
    });

    // 4. O ouvinte principal! Ele será acionado sempre que o servidor emitir um evento 'orderUpdate'
    socket.on('orderUpdate', (updatedOrder) => {
      console.log('Recebida atualização:', updatedOrder);
      
      // Atualiza o estado dos pedidos
      // Usamos uma função no setState para garantir que estamos usando o estado mais recente
      setOrders((prevOrders) => ({
        ...prevOrders,
        [updatedOrder.orderId]: updatedOrder.status, // Adiciona ou atualiza o pedido no objeto
      }));
    });

    // Função para lidar com a desconexão
    socket.on('disconnect', () => {
      console.log('❌ Desconectado do servidor WebSocket.');
    });

    // 5. Função de limpeza: Roda quando o componente é "desmontado"
    // Isso é importante para evitar conexões duplicadas
    return () => {
      socket.off('connect');
      socket.off('orderUpdate');
      socket.off('disconnect');
    };
  }, []); // O array vazio [] garante que este efeito rode apenas uma vez

  // 6. Renderização do componente
  return (
    <div className="App">
      <header className="App-header">
        <h1>Dashboard do Cliente</h1>
        <p>Acompanhe seus pedidos em tempo real</p>
        
        <div className="orders-list">
          {Object.keys(orders).length === 0 ? (
            <p className="no-orders">Aguardando atualizações de pedidos...</p>
          ) : (
            // Mapeia cada pedido no objeto 'orders' para um item da lista
            Object.keys(orders).map((orderId) => (
              <div key={orderId} className="order-item">
                <span className="order-id">Pedido: #{orderId}</span>
                <span className="order-status">{orders[orderId]}</span>
              </div>
            ))
          )}
        </div>
      </header>
    </div>
  );
}

export default App;