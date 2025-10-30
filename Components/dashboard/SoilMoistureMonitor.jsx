import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Droplets, AlertCircle, CheckCircle, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function SoilMoistureMonitor({ sensors = [], beds = [] }) {
  const queryClient = useQueryClient();

  const createTaskMutation = useMutation({
    mutationFn: async ({ bedId, bedName }) => {
      const user = await base44.auth.me();
      return base44.entities.Task.create({
        task_type: 'Watering',
        title: `Water ${bedName}`,
        description: `Soil moisture is low. Water this bed immediately.`,
        assigned_to: user.email,
        nursery_bed_id: bedId,
        due_date: new Date().toISOString().split('T')[0],
        status: 'Pending',
        priority: 'Urgent'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });

  // Get moisture data per bed
  const bedMoistureData = sensors
    .filter(s => s.nursery_bed_id)
    .map(sensor => {
      const bed = beds.find(b => b.id === sensor.nursery_bed_id);
      return {
        sensor,
        bed,
        moisture: sensor.current_soil_moisture || 0,
        status: sensor.moisture_status,
        needsWatering: sensor.needs_watering
      };
    })
    .sort((a, b) => a.moisture - b.moisture);

  const getMoistureColor = (moisture) => {
    if (moisture >= 60) return 'bg-green-500';
    if (moisture >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getStatusBadge = (status) => {
    if (status === 'OK') return 'bg-green-100 text-green-700 border-green-200';
    if (status === 'Warning') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    return 'bg-red-100 text-red-700 border-red-200';
  };

  const criticalBeds = bedMoistureData.filter(b => b.needsWatering);

  return (
    <Card className="shadow-lg border-none">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-xl">
            <Droplets className="w-6 h-6 text-blue-600" />
            Soil Moisture Per Bed
          </CardTitle>
          {criticalBeds.length > 0 && (
            <Badge className="bg-red-100 text-red-700 border-red-200 text-base px-3 py-1">
              <AlertCircle className="w-4 h-4 mr-1" />
              {criticalBeds.length} Needs Water
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {bedMoistureData.length === 0 ? (
          <div className="text-center py-12">
            <Droplets className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600">No moisture sensors configured</p>
            <p className="text-sm text-gray-400 mt-1">Add sensors to monitor soil moisture</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Critical Beds Alert */}
            {criticalBeds.length > 0 && (
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-1" />
                  <div className="flex-1">
                    <h3 className="font-bold text-red-900 text-lg mb-2">
                      ⚠️ Urgent: {criticalBeds.length} Bed{criticalBeds.length !== 1 ? 's' : ''} Need Watering
                    </h3>
                    <p className="text-red-700 text-sm mb-3">
                      These beds have critically low soil moisture and require immediate watering.
                    </p>
                    <div className="space-y-2">
                      {criticalBeds.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white rounded-lg p-3 border border-red-200">
                          <div>
                            <p className="font-semibold text-gray-900">{item.bed?.bed_name || item.sensor.nursery_bed_id}</p>
                            <p className="text-sm text-red-600">Moisture: {item.moisture}%</p>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => createTaskMutation.mutate({
                              bedId: item.sensor.nursery_bed_id,
                              bedName: item.bed?.bed_name || item.sensor.nursery_bed_id
                            })}
                            disabled={createTaskMutation.isPending}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Add Task
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* All Beds */}
            <div className="grid gap-3">
              {bedMoistureData.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    item.needsWatering 
                      ? 'bg-red-50 border-red-200 shadow-md' 
                      : 'bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 flex-1">
                      {/* Moisture Icon */}
                      <div className={`w-16 h-16 rounded-full ${getMoistureColor(item.moisture)} bg-opacity-20 flex items-center justify-center shrink-0`}>
                        <Droplets className={`w-8 h-8 ${
                          item.moisture >= 60 ? 'text-green-600' : 
                          item.moisture >= 40 ? 'text-yellow-600' : 
                          'text-red-600'
                        }`} />
                      </div>

                      {/* Bed Info */}
                      <div className="flex-1">
                        <h3 className="font-bold text-lg text-gray-900 mb-1">
                          {item.bed?.bed_name || item.sensor.location_name || 'Unnamed Bed'}
                        </h3>
                        <div className="flex items-center gap-3 flex-wrap">
                          <Badge className={getStatusBadge(item.status)}>
                            {item.status}
                          </Badge>
                          <span className="text-sm text-gray-600">
                            Sensor: {item.sensor.sensor_id}
                          </span>
                        </div>
                      </div>

                      {/* Moisture Level */}
                      <div className="text-right">
                        <div className="text-3xl font-bold text-gray-900">
                          {item.moisture}%
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          Soil Moisture
                        </div>
                      </div>
                    </div>

                    {/* Status Icon */}
                    <div className="shrink-0">
                      {item.needsWatering ? (
                        <div className="bg-red-100 rounded-full p-3">
                          <AlertCircle className="w-8 h-8 text-red-600" />
                        </div>
                      ) : (
                        <div className="bg-green-100 rounded-full p-3">
                          <CheckCircle className="w-8 h-8 text-green-600" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Moisture Bar */}
                  <div className="mt-4">
                    <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${getMoistureColor(item.moisture)} transition-all duration-500`}
                        style={{ width: `${item.moisture}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>0% Dry</span>
                      <span>100% Wet</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}