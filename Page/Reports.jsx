import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, Download, TrendingUp, Package, CheckCircle, Sprout, Calendar } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export default function Reports() {
  const { data: batches = [] } = useQuery({
    queryKey: ['batches'],
    queryFn: () => base44.entities.SeedlingBatch.list()
  });

  const { data: distributions = [] } = useQuery({
    queryKey: ['distributions'],
    queryFn: () => base44.entities.Distribution.list()
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => base44.entities.Task.list()
  });

  const { data: monitoring = [] } = useQuery({
    queryKey: ['monitoring'],
    queryFn: () => base44.entities.PostDistributionMonitoring.list()
  });

  // Calculate metrics
  const totalSeedlings = batches.reduce((sum, b) => sum + (b.quantity_received || 0), 0);
  const currentStock = batches.reduce((sum, b) => sum + (b.quantity_current || 0), 0);
  const totalDistributed = distributions.reduce((sum, d) => sum + d.quantity_distributed, 0);
  const completedTasks = tasks.filter(t => t.status === 'Completed').length;

  // Species distribution
  const speciesData = {};
  batches.forEach(batch => {
    if (batch.species) {
      speciesData[batch.species] = (speciesData[batch.species] || 0) + batch.quantity_current;
    }
  });

  const topSpecies = Object.entries(speciesData)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, value]) => ({ name, value }));

  // Monthly distribution trend
  const monthlyDist = {};
  distributions.forEach(d => {
    const month = new Date(d.distribution_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    monthlyDist[month] = (monthlyDist[month] || 0) + d.quantity_distributed;
  });

  const monthlyData = Object.entries(monthlyDist)
    .map(([month, count]) => ({ month, count }))
    .slice(-6);

  // Health status
  const healthData = [
    { name: 'Healthy', value: batches.filter(b => b.health_status === 'Healthy').length, color: '#22c55e' },
    { name: 'Warning', value: batches.filter(b => b.health_status === 'Warning').length, color: '#eab308' },
    { name: 'Unhealthy', value: batches.filter(b => b.health_status === 'Unhealthy').length, color: '#ef4444' }
  ];

  // Average survival rate
  const avgSurvivalRate = monitoring.length > 0 
    ? (monitoring.reduce((sum, m) => sum + (m.survival_rate || 0), 0) / monitoring.length).toFixed(1)
    : 0;

  const downloadReport = () => {
    const reportData = {
      'Report Generated': new Date().toLocaleDateString(),
      'Total Seedlings Received': totalSeedlings,
      'Current Stock': currentStock,
      'Total Distributed': totalDistributed,
      'Active Batches': batches.filter(b => b.status !== 'Distributed').length,
      'Completed Tasks': completedTasks,
      'Average Survival Rate': `${avgSurvivalRate}%`,
      'Top Species': topSpecies.map(s => `${s.name}: ${s.value}`).join(', ')
    };

    const csv = Object.entries(reportData).map(([key, value]) => `${key},${value}`).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `seedling-report-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Reports & Analytics</h1>
            <p className="text-gray-600 mt-1">Performance insights and statistics</p>
          </div>
          <Button 
            onClick={downloadReport}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
          >
            <Download className="w-5 h-5 mr-2" />
            Export Report
          </Button>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="shadow-lg border-none bg-gradient-to-br from-green-500 to-emerald-600 text-white">
            <CardContent className="pt-6">
              <Package className="w-8 h-8 mb-3 opacity-80" />
              <div className="text-3xl font-bold">{totalSeedlings.toLocaleString()}</div>
              <div className="text-sm opacity-90 mt-1">Total Received</div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none bg-gradient-to-br from-blue-500 to-cyan-600 text-white">
            <CardContent className="pt-6">
              <Sprout className="w-8 h-8 mb-3 opacity-80" />
              <div className="text-3xl font-bold">{currentStock.toLocaleString()}</div>
              <div className="text-sm opacity-90 mt-1">Current Stock</div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none bg-gradient-to-br from-orange-500 to-red-600 text-white">
            <CardContent className="pt-6">
              <TrendingUp className="w-8 h-8 mb-3 opacity-80" />
              <div className="text-3xl font-bold">{totalDistributed.toLocaleString()}</div>
              <div className="text-sm opacity-90 mt-1">Distributed</div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none bg-gradient-to-br from-purple-500 to-indigo-600 text-white">
            <CardContent className="pt-6">
              <CheckCircle className="w-8 h-8 mb-3 opacity-80" />
              <div className="text-3xl font-bold">{avgSurvivalRate}%</div>
              <div className="text-sm opacity-90 mt-1">Avg Survival</div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Monthly Distribution */}
          <Card className="shadow-lg border-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                Monthly Distribution Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Health Status */}
          <Card className="shadow-lg border-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-green-600" />
                Batch Health Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={healthData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {healthData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Top Species */}
        <Card className="shadow-lg border-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sprout className="w-5 h-5 text-green-600" />
              Top Species in Inventory
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={topSpecies} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={150} />
                <Tooltip />
                <Bar dataKey="value" fill="#10b981" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="shadow-lg border-none">
            <CardHeader>
              <CardTitle className="text-lg">Task Completion</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-green-600">{completedTasks}</div>
                  <p className="text-sm text-gray-600 mt-1">Completed tasks</p>
                </div>
                <CheckCircle className="w-12 h-12 text-green-500 opacity-20" />
              </div>
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-gray-600">
                  Total Tasks: {tasks.length}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none">
            <CardHeader>
              <CardTitle className="text-lg">Active Batches</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-blue-600">
                    {batches.filter(b => b.status !== 'Distributed' && b.status !== 'Depleted').length}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">Currently active</p>
                </div>
                <Package className="w-12 h-12 text-blue-500 opacity-20" />
              </div>
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-gray-600">
                  Total Batches: {batches.length}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none">
            <CardHeader>
              <CardTitle className="text-lg">Monitoring Visits</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-purple-600">{monitoring.length}</div>
                  <p className="text-sm text-gray-600 mt-1">Follow-up visits</p>
                </div>
                <Calendar className="w-12 h-12 text-purple-500 opacity-20" />
              </div>
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-gray-600">
                  Avg Survival: {avgSurvivalRate}%
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}