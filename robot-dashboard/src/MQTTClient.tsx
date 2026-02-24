import React, { useState, useEffect, useRef } from 'react';
import mqtt from 'mqtt';

const MQTTClient: React.FC = () => {
  const [connected, setConnected] = useState(false);
  const [battery, setBattery] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [mode, setMode] = useState('NORMAL');
  const clientRef = useRef<mqtt.MqttClient | null>(null);

  useEffect(() => {
    // Connexion au broker via WebSocket (port 9001)
    const client = mqtt.connect('ws://localhost:9001', {
      clientId: `react_dashboard_${Math.random().toString(16).substr(2, 8)}`,
      keepalive: 60
    });

    client.on('connect', () => {
      console.log('✅ Connecté au broker via WebSocket');
      setConnected(true);
      
      // S'abonner aux topics du robot
      client.subscribe('robot/status/#', { qos: 0 });
      client.subscribe('robot/diagnostic/#', { qos: 0 });
    });

    client.on('message', (topic, message) => {
      const payload = JSON.parse(message.toString());
      
      switch(topic) {
        case 'robot/status/battery':
          setBattery(payload.percentage);
          break;
        case 'robot/status/odom':
          setPosition({ x: payload.position.x, y: payload.position.y });
          break;
        case 'robot/diagnostic/report':
          console.log('Rapport diagnostic:', payload);
          // Afficher le rapport dans l'UI
          break;
      }
    });

    client.on('error', (err) => {
      console.error('Erreur MQTT:', err);
      setConnected(false);
    });

    clientRef.current = client;

    return () => {
      if (client) {
        client.end();
      }
    };
  }, []);

  // Fonction pour envoyer des commandes de vitesse
  const sendSpeed = (linear: number, angular: number) => {
    if (clientRef.current && connected) {
      const payload = {
        linear: { x: linear, y: 0, z: 0 },
        angular: { z: angular }
      };
      clientRef.current.publish('robot/cmd/vel', JSON.stringify(payload), { qos: 1 });
    }
  };

  // Fonction pour changer le mode
  const changeMode = (newMode: string) => {
    if (clientRef.current && connected) {
      clientRef.current.publish('robot/cmd/mode', newMode, { qos: 1 });
      setMode(newMode);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Pilotage Robot TGV</h1>
      
      {/* Status bar */}
      <div style={{ 
        background: connected ? '#4CAF50' : '#f44336', 
        color: 'white', 
        padding: '10px',
        borderRadius: '5px',
        marginBottom: '20px'
      }}>
        {connected ? '✅ Connecté au robot' : '❌ Déconnecté'}
      </div>

      {/* Informations */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        <div style={{ background: '#f0f0f0', padding: '15px', borderRadius: '8px' }}>
          <h3>Batterie</h3>
          <div style={{ fontSize: '24px' }}>{battery}%</div>
        </div>
        <div style={{ background: '#f0f0f0', padding: '15px', borderRadius: '8px' }}>
          <h3>Position</h3>
          <div>X: {position.x.toFixed(2)} m</div>
          <div>Y: {position.y.toFixed(2)} m</div>
        </div>
      </div>

      {/* Mode selector */}
      <div style={{ marginBottom: '20px' }}>
        <h3>Mode</h3>
        <button 
          onClick={() => changeMode('NORMAL')}
          style={{
            background: mode === 'NORMAL' ? '#2196F3' : '#ccc',
            color: 'white',
            padding: '10px 20px',
            marginRight: '10px',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Mode Normal
        </button>
        <button 
          onClick={() => changeMode('MAINTENANCE')}
          style={{
            background: mode === 'MAINTENANCE' ? '#FF9800' : '#ccc',
            color: 'white',
            padding: '10px 20px',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Mode Maintenance
        </button>
      </div>

      {/* Joystick simplifié */}
      <div style={{ marginBottom: '20px' }}>
        <h3>Contrôle</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 80px)', gap: '10px' }}>
          <div></div>
          <button onClick={() => sendSpeed(0.5, 0)}>⬆️ Avancer</button>
          <div></div>
          <button onClick={() => sendSpeed(0, 0.5)}>⬅️ Gauche</button>
          <button onClick={() => sendSpeed(0, 0)}>⏹️ Stop</button>
          <button onClick={() => sendSpeed(0, -0.5)}>➡️ Droite</button>
          <div></div>
          <button onClick={() => sendSpeed(-0.5, 0)}>⬇️ Reculer</button>
          <div></div>
        </div>
      </div>

      {/* Arrêt d'urgence */}
      <button 
        onClick={() => clientRef.current?.publish('robot/cmd/emergency', 'STOP', { qos: 2 })}
        style={{
          background: '#f44336',
          color: 'white',
          padding: '15px 30px',
          fontSize: '18px',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer',
          width: '100%'
        }}
      >
        🛑 ARRÊT D'URGENCE
      </button>
    </div>
  );
};

export default MQTTClient;
