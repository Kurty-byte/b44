import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sprout, AlertCircle, TrendingDown, LayoutGrid, List } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function SpeciesFilter({ batches, viewMode, setViewMode }) {
  const [sortBy, setSortBy] = React.useState("population");
  const [filter, setFilter] = React.useState("all");

  // Group batches by species
  const speciesData = {};
  batches.forEach(batch => {
    if (batch.species) {
      if (!speciesData[batch.species]) {
        speciesData[batch.species] = {
          species: batch.species,
          totalCount: 0,
          healthy: 0,
          needsCare: 0,
          dying: 0,
          beds: new Set()
        };
      }
      speciesData[batch.species].totalCount += batch.quantity_current || 0;
      
      if (batch.health_status === 'Healthy') {
        speciesData[batch.species].healthy += batch.quantity_current || 0;
      } else if (batch.health_status === 'Warning') {
        speciesData[batch.species].needsCare += batch.quantity_current || 0;
      } else {
        speciesData[batch.species].dying += batch.quantity_current || 0;
      }
      
      if (batch.nursery_bed_id) {
        speciesData[batch.species].beds.add(batch.nursery_bed_id);
      }
    }
  });

  // Convert to array and add status
  let speciesList = Object.values(speciesData).map(s => ({
    ...s,
    beds: Array.from(s.beds),
    status: s.dying > 0 ? 'Dying' : s.needsCare > 0 ? 'Needs Care' : 'Healthy'
  }));

  // Apply filter
  if (filter !== 'all') {
    speciesList = speciesList.filter(s => s.status === filter);
  }

  // Apply sort
  if (sortBy === 'alphabetical') {
    speciesList.sort((a, b) => a.species.localeCompare(b.species));
  } else {
    speciesList.sort((a, b) => b.totalCount - a.totalCount);
  }

  const getStatusColor = (status) => {
    if (status === 'Healthy') return 'bg-green-100 text-green-700 border-green-200';
    if (status === 'Needs Care') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    return 'bg-red-100 text-red-700 border-red-200';
  };

  const getStatusIcon = (status) => {
    if (status === 'Healthy') return <Sprout className="w-4 h-4" />;
    if (status === 'Needs Care') return <AlertCircle className="w-4 h-4" />;
    return <TrendingDown className="w-4 h-4" />;
  };

  return (
    <Card className="shadow-lg border-none">
      <CardHeader>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <CardTitle className="text-xl flex items-center gap-2">
            <Sprout className="w-6 h-6 text-green-600" />
            Species Overview
          </CardTitle>
          <div className="flex gap-2 flex-wrap">
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="population">By Population</SelectItem>
                <SelectItem value="alphabetical">Alphabetical</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Healthy">Healthy</SelectItem>
                <SelectItem value="Needs Care">Needs Care</SelectItem>
                <SelectItem value="Dying">Dying</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
              <Button
                size="sm"
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                onClick={() => setViewMode('list')}
                className="h-9"
              >
                <List className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant={viewMode === 'chart' ? 'default' : 'ghost'}
                onClick={() => setViewMode('chart')}
                className="h-9"
              >
                <LayoutGrid className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {viewMode === 'list' ? (
          <div className="space-y-3">
            {speciesList.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No species found</p>
            ) : (
              speciesList.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border-2 bg-gradient-to-r from-green-50 to-emerald-50 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-900 mb-2">{item.species}</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        <div>
                          <span className="text-gray-500 text-xs">Total Count</span>
                          <p className="font-bold text-xl text-green-600">{item.totalCount}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 text-xs">Healthy</span>
                          <p className="font-semibold text-green-600">{item.healthy}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 text-xs">Needs Care</span>
                          <p className="font-semibold text-yellow-600">{item.needsCare}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 text-xs">Dying</span>
                          <p className="font-semibold text-red-600">{item.dying}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.beds.length > 0 && (
                          <Badge variant="outline" className="text-xs">
                            📍 {item.beds.length} bed{item.beds.length !== 1 ? 's' : ''}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Badge className={`${getStatusColor(item.status)} flex items-center gap-1 px-3 py-1`}>
                      {getStatusIcon(item.status)}
                      {item.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div>
            {speciesList.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No species found</p>
            ) : (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={speciesList.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="species" 
                    angle={-45} 
                    textAnchor="end" 
                    height={100}
                  />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="healthy" stackId="a" fill="#22c55e" name="Healthy" />
                  <Bar dataKey="needsCare" stackId="a" fill="#eab308" name="Needs Care" />
                  <Bar dataKey="dying" stackId="a" fill="#ef4444" name="Dying" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}