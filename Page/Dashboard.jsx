import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Sprout, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  Package,
  Activity,
  Thermometer
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import SpeciesFilter from "../components/dashboard/SpeciesFilter";
import EnvironmentalMonitor from "../components/dashboard/EnvironmentalMonitor";
import SoilMoistureMonitor from "../components/dashboard/SoilMoistureMonitor";

export default function Dashboard() {
  const [viewMode, setViewMode] = React.useState('list');

  const { data: batches = [] } = useQuery({
    queryKey: ['batches'],
    queryFn: () => base44.entities.SeedlingBatch.list('-created_date')
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list('-created_date')
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['requests'],
    queryFn: () => base44.entities.SeedlingRequest.list('-created_date')
  });

  const { data: distributions = [] } = useQuery({
    queryKey: ['distributions'],
    queryFn: () => base44.entities.Distribution.list('-created_date')
  });

  const { data: sensors = [] } = useQuery({
    queryKey: ['sensors'],
    queryFn: () => base44.entities.EnvironmentalSensor.list()
  });

  const { data: beds = [] } = useQuery({
    queryKey: ['beds'],
    queryFn: () => base44.entities.NurseryBed.list()
  });

  const totalSeedlings = batches.reduce((sum, b) => sum + (b.quantity_current || 0), 0);
  const healthyBatches = batches.filter(b => b.health_status === 'Healthy').length;
  const pendingTasks = tasks.filter(t => t.status === 'Pending').length;
  const pendingRequests = requests.filter(r => r.status === 'Pending Site Validation').length;
  const distributedToday = distributions.filter(d => {
    const today = new Date().toISOString().split('T')[0];
    return d.distribution_date === today;
  }).reduce((sum, d) => sum + d.quantity_distributed, 0);

  const urgentTasks = tasks
    .filter(t => t.status === 'Pending' || t.status === 'Late')
    .slice(0, 5);

  const recentBatches = batches.slice(0, 4);

  // Environmental alerts
  const environmentalAlerts = sensors.filter(s => s.alert_triggered);
  const needsWateringCount = sensors.filter(s => s.needs_watering).length;

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">Seedling nursery overview</p>
          </div>
          <div className="flex gap-2">
            <Link to={createPageUrl("Tasks")}>
              <Button className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700">
                <Clock className="w-4 h-4 mr-2" />
                My Tasks
              </Button>
            </Link>
          </div>
        </div>

        {/* Environmental Alerts Banner */}
        {(environmentalAlerts.length > 0 || needsWateringCount > 0) && (
          <div className="bg-gradient-to-r from-red-500 to-orange-600 text-white rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start gap-4">
              <AlertCircle className="w-10 h-10 shrink-0 mt-1" />
              <div className="flex-1">
                <h2 className="text-2xl font-bold mb-2">⚠️ Attention Required!</h2>
                <div className="space-y-1 text-lg">
                  {environmentalAlerts.length > 0 && (
                    <p>• {environmentalAlerts.length} environmental alert{environmentalAlerts.length !== 1 ? 's' : ''}</p>
                  )}
                  {needsWateringCount > 0 && (
                    <p>• {needsWateringCount} bed{needsWateringCount !== 1 ? 's' : ''} need watering urgently</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-none shadow-lg bg-gradient-to-br from-green-500 to-emerald-600 text-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium opacity-90">Total Seedlings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-bold">{totalSeedlings.toLocaleString()}</div>
                  <p className="text-xs opacity-80 mt-1">In nursery now</p>
                </div>
                <Sprout className="w-12 h-12 opacity-30" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Healthy Batches</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-bold text-green-600">{healthyBatches}</div>
                  <p className="text-xs text-gray-500 mt-1">of {batches.length} total</p>
                </div>
                <CheckCircle className="w-10 h-10 text-green-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Pending Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-bold text-orange-600">{pendingTasks}</div>
                  <p className="text-xs text-gray-500 mt-1">Need attention</p>
                </div>
                <Clock className="w-10 h-10 text-orange-500 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-lg hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Distributed Today</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-3xl font-bold text-blue-600">{distributedToday}</div>
                  <p className="text-xs text-gray-500 mt-1">Seedlings</p>
                </div>
                <Package className="w-10 h-10 text-blue-500 opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 h-auto p-1 bg-gray-100 rounded-xl">
            <TabsTrigger 
              value="overview" 
              className="data-[state=active]:bg-white data-[state=active]:shadow-md rounded-lg py-3 text-sm md:text-base"
            >
              <Activity className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger 
              value="species" 
              className="data-[state=active]:bg-white data-[state=active]:shadow-md rounded-lg py-3 text-sm md:text-base"
            >
              <Sprout className="w-4 h-4 mr-2" />
              Species
            </TabsTrigger>
            <TabsTrigger 
              value="environment" 
              className="data-[state=active]:bg-white data-[state=active]:shadow-md rounded-lg py-3 text-sm md:text-base"
            >
              <Thermometer className="w-4 h-4 mr-2" />
              Environment
            </TabsTrigger>
            <TabsTrigger 
              value="moisture" 
              className="data-[state=active]:bg-white data-[state=active]:shadow-md rounded-lg py-3 text-sm md:text-base"
            >
              <Activity className="w-4 h-4 mr-2" />
              Moisture
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Alerts Section */}
            {(pendingRequests > 0 || urgentTasks.length > 0) && (
              <div className="grid md:grid-cols-2 gap-4">
                {pendingRequests > 0 && (
                  <Card className="border-l-4 border-l-yellow-500 shadow-lg">
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-yellow-600" />
                        <CardTitle className="text-lg">Pending Requests</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600">
                        {pendingRequests} seedling request{pendingRequests !== 1 ? 's' : ''} waiting for site validation
                      </p>
                      <Link to={createPageUrl("Requests")}>
                        <Button variant="outline" className="mt-3" size="sm">
                          Review Requests
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                )}

                {urgentTasks.length > 0 && (
                  <Card className="border-l-4 border-l-red-500 shadow-lg">
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-red-600" />
                        <CardTitle className="text-lg">Urgent Tasks</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600">
                        {urgentTasks.length} task{urgentTasks.length !== 1 ? 's' : ''} need immediate attention
                      </p>
                      <Link to={createPageUrl("Tasks")}>
                        <Button variant="outline" className="mt-3" size="sm">
                          View Tasks
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* Recent Activity */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Recent Batches */}
              <Card className="shadow-lg border-none">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-green-600" />
                    Recent Batches
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {recentBatches.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No batches yet</p>
                  ) : (
                    <div className="space-y-3">
                      {recentBatches.map((batch) => (
                        <div
                          key={batch.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 border border-green-100"
                        >
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900">{batch.species}</p>
                            <p className="text-sm text-gray-600">
                              {batch.quantity_current} seedlings • {batch.batch_id}
                            </p>
                          </div>
                          <Badge
                            className={
                              batch.health_status === 'Healthy'
                                ? 'bg-green-100 text-green-700 border-green-200'
                                : batch.health_status === 'Warning'
                                ? 'bg-yellow-100 text-yellow-700 border-yellow-200'
                                : 'bg-red-100 text-red-700 border-red-200'
                            }
                          >
                            {batch.health_status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  <Link to={createPageUrl("Inventory")}>
                    <Button variant="outline" className="w-full mt-4">
                      View All Batches
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              {/* Today's Tasks */}
              <Card className="shadow-lg border-none">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    Today's Tasks
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {urgentTasks.length === 0 ? (
                    <div className="text-center py-8">
                      <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
                      <p className="text-gray-600">All tasks completed!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {urgentTasks.map((task) => (
                        <div
                          key={task.id}
                          className="flex items-start gap-3 p-3 rounded-xl bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-100"
                        >
                          <div className="flex-1">
                            <p className="font-semibold text-gray-900">{task.title}</p>
                            <p className="text-sm text-gray-600">{task.task_type}</p>
                          </div>
                          <Badge
                            className={
                              task.priority === 'Urgent'
                                ? 'bg-red-100 text-red-700 border-red-200'
                                : task.priority === 'High'
                                ? 'bg-orange-100 text-orange-700 border-orange-200'
                                : 'bg-blue-100 text-blue-700 border-blue-200'
                            }
                          >
                            {task.priority}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  <Link to={createPageUrl("Tasks")}>
                    <Button variant="outline" className="w-full mt-4">
                      View All Tasks
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Species Tab */}
          <TabsContent value="species">
            <SpeciesFilter batches={batches} viewMode={viewMode} setViewMode={setViewMode} />
          </TabsContent>

          {/* Environment Tab */}
          <TabsContent value="environment">
            <EnvironmentalMonitor sensors={sensors} />
          </TabsContent>

          {/* Moisture Tab */}
          <TabsContent value="moisture">
            <SoilMoistureMonitor sensors={sensors} beds={beds} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}