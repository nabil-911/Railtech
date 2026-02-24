#!/usr/bin/env python3
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist
from nav_msgs.msg import Odometry
from sensor_msgs.msg import BatteryState
from std_msgs.msg import String, Bool
import json
import paho.mqtt.client as mqtt

class MQTTBridge(Node):
    def __init__(self):
        super().__init__('mqtt_bridge')
        
        # Déclaration des paramètres
        self.declare_parameter('broker_host', 'localhost')
        self.declare_parameter('broker_port', 1883)
        self.declare_parameter('client_id', 'ros_mqtt_bridge')
        
        broker_host = self.get_parameter('broker_host').value
        broker_port = self.get_parameter('broker_port').value
        client_id = self.get_parameter('client_id').value
        
        # Connexion MQTT
        self.mqtt_client = mqtt.Client(client_id=client_id)
        self.mqtt_client.on_connect = self.on_mqtt_connect
        self.mqtt_client.on_message = self.on_mqtt_message
        
        try:
            self.mqtt_client.connect(broker_host, broker_port, 60)
            self.mqtt_client.loop_start()
            self.get_logger().info(f'✅ Connecté au broker MQTT {broker_host}:{broker_port}')
        except Exception as e:
            self.get_logger().error(f'❌ Erreur de connexion MQTT: {e}')
            return
        
        # Publishers ROS (pour les données reçues de MQTT)
        self.pub_cmd_vel = self.create_publisher(Twist, '/cmd_vel', 10)
        self.pub_emergency = self.create_publisher(Bool, '/emergency_stop', 10)
        self.pub_mode = self.create_publisher(String, '/mode_switch', 10)
        
        # Subscribers ROS (pour envoyer des données vers MQTT)
        self.sub_odom = self.create_subscription(Odometry, '/odom', self.odom_callback, 10)
        self.sub_battery = self.create_subscription(BatteryState, '/battery', self.battery_callback, 10)
        self.sub_diagnostic = self.create_subscription(String, '/diagnostic/report', self.diagnostic_callback, 10)
        
        self.get_logger().info('Bridge MQTT prêt')

    def on_mqtt_connect(self, client, userdata, flags, rc):
        if rc == 0:
            self.get_logger().info('✅ Connecté au broker MQTT')
            # S'abonner aux topics MQTT entrants
            self.mqtt_client.subscribe('robot/cmd/#')
        else:
            self.get_logger().error(f'❌ Échec connexion MQTT, code {rc}')

    def on_mqtt_message(self, client, userdata, msg):
        self.get_logger().debug(f'Message MQTT reçu sur {msg.topic}: {msg.payload}')
        try:
            if msg.topic == 'robot/cmd/vel':
                data = json.loads(msg.payload)
                twist = Twist()
                twist.linear.x = data.get('linear', {}).get('x', 0.0)
                twist.angular.z = data.get('angular', {}).get('z', 0.0)
                self.pub_cmd_vel.publish(twist)
                self.get_logger().info(f'Commande vitesse reçue: lin={twist.linear.x}, ang={twist.angular.z}')
                
            elif msg.topic == 'robot/cmd/emergency':
                emergency = Bool()
                emergency.data = True
                self.pub_emergency.publish(emergency)
                self.get_logger().warn('🚨 Arrêt d\'urgence reçu')
                
            elif msg.topic == 'robot/cmd/mode':
                mode = String()
                mode.data = msg.payload.decode()
                self.pub_mode.publish(mode)
                self.get_logger().info(f'Mode changé: {mode.data}')
                
        except Exception as e:
            self.get_logger().error(f'Erreur traitement MQTT: {e}')

    def odom_callback(self, msg):
        # Publier l'odométrie sur MQTT
        payload = {
            'position': {
                'x': msg.pose.pose.position.x,
                'y': msg.pose.pose.position.y,
                'z': msg.pose.pose.position.z
            },
            'orientation': {
                'x': msg.pose.pose.orientation.x,
                'y': msg.pose.pose.orientation.y,
                'z': msg.pose.pose.orientation.z,
                'w': msg.pose.pose.orientation.w
            },
            'linear_velocity': msg.twist.twist.linear.x,
            'angular_velocity': msg.twist.twist.angular.z
        }
        self.mqtt_client.publish('robot/status/odom', json.dumps(payload))

    def battery_callback(self, msg):
        payload = {
            'voltage': msg.voltage,
            'percentage': msg.percentage,
            'present': msg.present
        }
        self.mqtt_client.publish('robot/status/battery', json.dumps(payload))

    def diagnostic_callback(self, msg):
        self.mqtt_client.publish('robot/diagnostic/report', msg.data)

def main(args=None):
    rclpy.init(args=args)
    node = MQTTBridge()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
    