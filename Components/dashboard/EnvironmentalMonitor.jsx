import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Thermometer, Droplets, Sprout, AlertTriangle, TrendingUp } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function EnvironmentalMonitor({ sensors = [] }) {
  // Calculate averages
  const avgTemp = sensors.length > 0
    ? (sensors.reduce((sum, s) => sum + (s.current_temperature || 0), 0) / sensors.length).toFixed(1)
    : 0;
  
  const avgHumidity = sensors.length > 0
    ? (sensors.reduce((sum, s) => sum + (s.current_humidity || 0), 0) / sensors.length).toFixed(1)
    : 0;
  
  const avgMoisture = sensors.length > 0
    ? (sensors.reduce((sum, s) => sum + (s.current_soil_moisture || 0), 0) / sensors.length).toFixed(1)
    : 0;

  // Get overall status
  const getOverallStatus = (sensors, type) => {
    if (sensors.length === 0) return 'OK';
    const criticalCount = sensors.filter(s => s[`${type}_status`] === 'Critical').length;
    const warningCount = sensors.filter(s => s[`${type}_status`] === 'Warning').length;
    
    if (criticalCount > 0) return 'Critical';
    if (warningCount > 0) return 'Warning';
    return 'OK';
  };

  const tempStatus = getOverallStatus(sensors, 'temperature');
  const humidityStatus = getOverallStatus(sensors, 'humidity');
  const moistureStatus = getOverallStatus(sensors, 'moisture');

  const getStatusColor = (status) => {
    if (status === 'OK') return 'bg-green-100 text-green-700 border-green-300';
    if (status === 'Warning') return 'bg-yellow-100 text-yellow-700 border-yellow-300';
    return 'bg-red-100 text-red-700 border-red-300';
  };

  const getStatusBg = (status) => {
    if (status === 'OK') return 'from-green-500 to-emerald-600';
    if (status === 'Warning') return 'from-yellow-500 to-orange-600';
    return 'from-red-500 to-rose-600';
  };

  // Mock trend data (in real app, this would come from historical readings)
  const trendData = [
    { time: '6h ago', temp: 24, humidity: 65, moisture: 70 },
    { time: '5h ago', temp: 25, humidity: 63, moisture: 68 },
    { time: '4h ago', temp: 26, humidity: 60, moisture: 65 },
    { time: '3h ago', temp: 27, humidity: 58, moisture: 62 },
    { time: '2h ago', temp: 28, humidity: 55, moisture: 60 },
    { time: '1h ago', temp: 27, humidity: 57, moisture: 58 },
    { time: 'Now', temp: parseFloat(avgTemp), humidity: parseFloat(avgHumidity), moisture: parseFloat(avgMoisture) }
  ];

  // Active alerts
  const alerts = sensors.filter(s => s.alert_triggered);

  return (
    <div className="space-y-6">
      {/* Main Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Temperature */}
        <Card className={`shadow-lg border-none bg-gradient-to-br ${getStatusBg(tempStatus)} text-white`}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <Thermometer className="w-10 h-10 opacity-80" />
              <Badge className={getStatusColor(tempStatus)}>
                {tempStatus}
              </Badge>
            </div>
            <div className="text-4xl font-bold mb-1">{avgTemp}°C</div>
            <div className="text-sm opacity-90">Temperature</div>
          </CardContent>
        </Card>

        {/* Humidity */}
        <Card className={`shadow-lg border-none bg-gradient-to-br ${getStatusBg(humidityStatus)} text-white`}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <Droplets className="w-10 h-10 opacity-80" />
              <Badge className={getStatusColor(humidityStatus)}>
                {humidityStatus}
              </Badge>
            </div>
            <div className="text-4xl font-bold mb-1">{avgHumidity}%</div>
            <div className="text-sm opacity-90">Humidity</div>
          </CardContent>
        </Card>

        {/* Soil Moisture */}
        <Card className={`shadow-lg border-none bg-gradient-to-br ${getStatusBg(moistureStatus)} text-white`}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <Sprout className="w-10 h-10 opacity-80" />
              <Badge className={getStatusColor(moistureStatus)}>
                {moistureStatus}
              </Badge>
            </div>
            <div className="text-4xl font-bold mb-1">{avgMoisture}%</div>
            <div className="text-sm opacity-90">Soil Moisture</div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert, idx) => (
            <Alert key={idx} variant="destructive" className="border-2">
              <AlertTriangle className="h-5 w-5" />
              <AlertDescription className="font-medium">
                {alert.location_name || alert.sensor_id}: {alert.alert_message}
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* Trend Chart */}
      <Card className="shadow-lg border-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Daily Trends (Last 6 Hours)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="temp" 
                stroke="#ef4444" 
                name="Temp (°C)"
                strokeWidth={2}
              />
              <Line 
                type="monotone" 
                dataKey="humidity" 
                stroke="#3b82f6" 
                name="Humidity (%)"
                strokeWidth={2}
              />
              <Line 
                type="monotone" 
                dataKey="moisture" 
                stroke="#22c55e" 
                name="Moisture (%)"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Status Legend */}
      <Card className="shadow-lg border-none bg-gradient-to-r from-gray-50 to-gray-100">
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-6 justify-center">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-green-500"></div>
              <span className="text-sm font-medium">OK - Optimal Range</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
              <span className="text-sm font-medium">Warning - Attention Needed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-red-500"></div>
              <span className="text-sm font-medium">Critical - Immediate Action</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}