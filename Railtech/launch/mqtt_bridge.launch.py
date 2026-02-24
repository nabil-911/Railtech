import os
from launch import LaunchDescription
from launch_ros.actions import Node
from ament_index_python.packages import get_package_share_directory

def generate_launch_description():
    config_path = os.path.join(
        get_package_share_directory('articubot_one'),
        'config',
        'mqtt_params.yaml'
    )
    
    return LaunchDescription([
    Node(
    
        package='mqtt_client',
        executable='mqtt_client',   # <-- changer ici
        name='mqtt_bridge',
        parameters=[config_path],
        output='screen'
    )])