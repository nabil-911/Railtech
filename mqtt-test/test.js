const mqtt = require('mqtt');

// Connexion au broker via WebSocket (port 9001)
const client = mqtt.connect('ws://localhost:9001');

client.on('connect', () => {
  console.log('✅ Connecté au broker via WebSocket');
  
  // Publier un message sur le topic 'test'
  client.publish('test', 'Hello depuis Node.js');
  console.log('📤 Message publié sur test');
  
  // S'abonner au topic 'test'
  client.subscribe('test', (err) => {
    if (!err) {
      console.log('📡 Abonné au topic test');
    } else {
      console.error('Erreur abonnement:', err);
    }
  });
});

client.on('message', (topic, message) => {
  console.log(`📩 Message reçu sur ${topic}: ${message.toString()}`);
  // Fermer la connexion après réception (optionnel)
  client.end();
});

client.on('error', (err) => {
  console.error('❌ Erreur de connexion:', err);
});
