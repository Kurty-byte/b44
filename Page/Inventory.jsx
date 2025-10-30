import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Camera, Plus, Package, Sprout, Upload, Loader2, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Inventory() {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [uploading, setUploading] = useState(false);
  const [classifying, setClassifying] = useState(false);

  const queryClient = useQueryClient();

  const { data: batches = [], isLoading } = useQuery({
    queryKey: ['batches'],
    queryFn: () => base44.entities.SeedlingBatch.list('-created_date')
  });

  const { data: beds = [] } = useQuery({
    queryKey: ['beds'],
    queryFn: () => base44.entities.NurseryBed.list()
  });

  const [formData, setFormData] = useState({
    date_received: new Date().toISOString().split('T')[0],
    source: '',
    delivered_by: '',
    species: '',
    quantity_received: '',
    batch_id: `BATCH-${Date.now()}`,
    sample_image_url: '',
    nursery_bed_id: '',
    status: 'Received',
    health_status: 'Healthy',
    notes: ''
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.SeedlingBatch.create({
      ...data,
      quantity_current: data.quantity_received,
      quantity_distributed: 0,
      quantity_lost: 0
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      setShowAddDialog(false);
      resetForm();
    }
  });

  const resetForm = () => {
    setFormData({
      date_received: new Date().toISOString().split('T')[0],
      source: '',
      delivered_by: '',
      species: '',
      quantity_received: '',
      batch_id: `BATCH-${Date.now()}`,
      sample_image_url: '',
      nursery_bed_id: '',
      status: 'Received',
      health_status: 'Healthy',
      notes: ''
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, sample_image_url: file_url }));

      // AI Classification
      setClassifying(true);
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: "Identify the tree or plant species in this image. Provide only the common name and scientific name. Be specific.",
        file_urls: [file_url]
      });
      
      if (result) {
        setFormData(prev => ({ ...prev, species: result }));
      }
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
      setClassifying(false);
    }
  };

  const handleSubmit = () => {
    createMutation.mutate(formData);
  };

  const filteredBatches = batches
    .filter(b => filterStatus === "all" || b.status === filterStatus)
    .filter(b => 
      b.species?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.batch_id?.toLowerCase().includes(searchTerm.toLowerCase())
    );

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Seedling Inventory</h1>
            <p className="text-gray-600 mt-1">Manage all seedling batches</p>
          </div>

          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button 
                size="lg"
                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add New Batch
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-2xl">Register New Seedling Batch</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Batch ID</Label>
                    <Input 
                      value={formData.batch_id} 
                      disabled
                      className="bg-gray-50"
                    />
                  </div>
                  <div>
                    <Label>Date Received</Label>
                    <Input 
                      type="date"
                      value={formData.date_received}
                      onChange={(e) => setFormData({...formData, date_received: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <Label>Source/Origin</Label>
                  <Input 
                    placeholder="Where did these seedlings come from?"
                    value={formData.source}
                    onChange={(e) => setFormData({...formData, source: e.target.value})}
                  />
                </div>

                <div>
                  <Label>Delivered By</Label>
                  <Input 
                    placeholder="Name of person/organization"
                    value={formData.delivered_by}
                    onChange={(e) => setFormData({...formData, delivered_by: e.target.value})}
                  />
                </div>

                <div>
                  <Label>Upload Sample Photo</Label>
                  <div className="mt-2">
                    <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-green-300 rounded-xl cursor-pointer bg-green-50 hover:bg-green-100 transition-colors">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        {uploading ? (
                          <>
                            <Loader2 className="w-12 h-12 text-green-600 animate-spin mb-3" />
                            <p className="text-sm text-gray-600">Uploading...</p>
                          </>
                        ) : classifying ? (
                          <>
                            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-3" />
                            <p className="text-sm text-gray-600">AI identifying species...</p>
                          </>
                        ) : formData.sample_image_url ? (
                          <>
                            <img 
                              src={formData.sample_image_url} 
                              alt="Sample" 
                              className="w-full h-40 object-cover rounded-lg"
                            />
                            <p className="text-xs text-green-600 mt-2">Photo uploaded ✓</p>
                          </>
                        ) : (
                          <>
                            <Camera className="w-12 h-12 text-green-600 mb-3" />
                            <p className="text-sm text-gray-700 font-medium">Take Photo or Upload</p>
                            <p className="text-xs text-gray-500 mt-1">AI will identify the species</p>
                          </>
                        )}
                      </div>
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*"
                        capture="environment"
                        onChange={handleImageUpload}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <Label>Species</Label>
                  <Input 
                    placeholder="Tree/plant species (AI will suggest)"
                    value={formData.species}
                    onChange={(e) => setFormData({...formData, species: e.target.value})}
                  />
                </div>

                <div>
                  <Label>Number of Seedlings</Label>
                  <Input 
                    type="number"
                    placeholder="0"
                    value={formData.quantity_received}
                    onChange={(e) => setFormData({...formData, quantity_received: parseInt(e.target.value) || 0})}
                  />
                </div>

                <div>
                  <Label>Assign to Nursery Bed (Optional)</Label>
                  <Select 
                    value={formData.nursery_bed_id}
                    onValueChange={(value) => setFormData({...formData, nursery_bed_id: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a bed" />
                    </SelectTrigger>
                    <SelectContent>
                      {beds.map(bed => (
                        <SelectItem key={bed.id} value={bed.id}>
                          {bed.bed_name} ({bed.current_occupancy}/{bed.capacity})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Notes</Label>
                  <Textarea 
                    placeholder="Any additional information..."
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    rows={3}
                  />
                </div>

                <Button 
                  onClick={handleSubmit}
                  disabled={createMutation.isPending || !formData.species || !formData.quantity_received}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                  size="lg"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Package className="w-5 h-5 mr-2" />
                      Register Batch
                    </>
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <Card className="shadow-lg border-none">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input 
                  placeholder="Search by species or batch ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Received">Received</SelectItem>
                  <SelectItem value="Growing">Growing</SelectItem>
                  <SelectItem value="Ready">Ready</SelectItem>
                  <SelectItem value="Distributed">Distributed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Batches Grid */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-green-600" />
          </div>
        ) : filteredBatches.length === 0 ? (
          <Card className="shadow-lg border-none">
            <CardContent className="py-12 text-center">
              <Sprout className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No seedling batches found</p>
              <p className="text-sm text-gray-400 mt-1">Start by adding a new batch</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredBatches.map((batch) => (
                <motion.div
                  key={batch.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card className="shadow-lg border-none hover:shadow-xl transition-shadow overflow-hidden group">
                    {batch.sample_image_url && (
                      <div className="h-48 overflow-hidden bg-gray-100">
                        <img 
                          src={batch.sample_image_url} 
                          alt={batch.species}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-xl">{batch.species}</CardTitle>
                          <p className="text-sm text-gray-500 mt-1">{batch.batch_id}</p>
                        </div>
                        <Badge className={
                          batch.health_status === 'Healthy' 
                            ? 'bg-green-100 text-green-700 border-green-200' 
                            : batch.health_status === 'Warning'
                            ? 'bg-yellow-100 text-yellow-700 border-yellow-200'
                            : 'bg-red-100 text-red-700 border-red-200'
                        }>
                          {batch.health_status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Current Stock:</span>
                          <span className="font-semibold text-gray-900">{batch.quantity_current}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Received:</span>
                          <span className="font-semibold text-gray-900">{batch.quantity_received}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Source:</span>
                          <span className="font-medium text-gray-700 truncate ml-2">{batch.source}</span>
                        </div>
                        <div className="pt-2">
                          <Badge variant="outline" className="text-xs">
                            {batch.status}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}