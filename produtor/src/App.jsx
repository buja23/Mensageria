// produtor/src/App.jsx

import React, { useState } from 'react';
import axios from 'axios';
import './App.css'; // Pode estilizar como preferir

function App() {
  // 1. Estados para controlar os inputs do formulário
  const [orderId, setOrderId] = useState('');
  const [status, setStatus] = useState('Recebido'); // Valor inicial do status
  const [message, setMessage] = useState(''); // Para feedback ao usuário

  // Lista de status possíveis para o pedido
  const statusOptions = ['Recebido', 'Em preparação', 'A caminho', 'Entregue', 'Cancelado'];

  // 2. Função chamada ao enviar o formulário
  const handleSubmit = async (event) => {
    event.preventDefault(); // Impede o recarregamento da página
    setMessage(''); // Limpa a mensagem anterior

    if (!orderId) {
      setMessage('Por favor, insira o ID do pedido.');
      return;
    }

    try {
      // 3. Faz a requisição POST para o nosso backend
      const response = await axios.post('http://localhost:3001/update-status', {
        orderId: orderId,
        status: status,
      });
      
      console.log('Resposta do servidor:', response.data);
      setMessage(`Status do pedido #${orderId} enviado para atualização!`);
      
      // Limpa o campo do ID do pedido após o sucesso
      setOrderId('');

    } catch (error) {
      console.error('Erro ao enviar atualização:', error);
      setMessage('Falha ao enviar a atualização. Verifique o console.');
    }
  };

  // 4. Estrutura JSX do componente
  return (
    <div className="App">
      <header className="App-header">
        <h1>Painel do Lojista</h1>
        <p>Atualizar Status do Pedido</p>
        
        <form onSubmit={handleSubmit} className="status-form">
          <div className="form-group">
            <label htmlFor="orderId">ID do Pedido:</label>
            <input
              type="text"
              id="orderId"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="Ex: ABC-123"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="status">Novo Status:</label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          
          <button type="submit">Atualizar Status</button>
        </form>

        {message && <p className="feedback-message">{message}</p>}
      </header>
    </div>
  );
}

export default App;