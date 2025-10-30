import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { TruckIcon, QrCode, Camera, Package, Loader2, CheckCircle, Calendar } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Distribution() {
  const [showDistributeDialog, setShowDistributeDialog] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const queryClient = useQueryClient();

  const { data: distributions = [], isLoading } = useQuery({
    queryKey: ['distributions'],
    queryFn: () => base44.entities.Distribution.list('-distribution_date')
  });

  const { data: batches = [] } = useQuery({
    queryKey: ['batches'],
    queryFn: () => base44.entities.SeedlingBatch.filter({ status: 'Ready' })
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['requests'],
    queryFn: () => base44.entities.SeedlingRequest.filter({ status: 'Ready for Distribution' })
  });

  const [formData, setFormData] = useState({
    distribution_date: new Date().toISOString().split('T')[0],
    batch_id: '',
    request_id: '',
    species: '',
    quantity_distributed: '',
    recipient_name: '',
    recipient_contact: '',
    releasing_officer: '',
    distribution_photo_url: '',
    qr_code_scanned: false,
    follow_up_scheduled: true,
    next_monitoring_date: '',
    notes: ''
  });

  const distributeMutation = useMutation({
    mutationFn: async (data) => {
      const batch = batches.find(b => b.id === data.batch_id);
      
      // Create distribution record
      await base44.entities.Distribution.create({
        ...data,
        distribution_id: `DIST-${Date.now()}`
      });

      // Update batch quantities
      if (batch) {
        await base44.entities.SeedlingBatch.update(batch.id, {
          quantity_current: batch.quantity_current - data.quantity_distributed,
          quantity_distributed: (batch.quantity_distributed || 0) + data.quantity_distributed,
          status: (batch.quantity_current - data.quantity_distributed) <= 0 ? 'Distributed' : batch.status
        });
      }

      // Update request status if linked
      if (data.request_id) {
        await base44.entities.SeedlingRequest.update(data.request_id, {
          status: 'Distributed'
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['distributions'] });
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      setShowDistributeDialog(false);
      resetForm();
    }
  });

  const resetForm = () => {
    setFormData({
      distribution_date: new Date().toISOString().split('T')[0],
      batch_id: '',
      request_id: '',
      species: '',
      quantity_distributed: '',
      recipient_name: '',
      recipient_contact: '',
      releasing_officer: '',
      distribution_photo_url: '',
      qr_code_scanned: false,
      follow_up_scheduled: true,
      next_monitoring_date: '',
      notes: ''
    });
  };

  const handlePhotoCapture = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, distribution_photo_url: file_url }));
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleBatchSelect = (batchId) => {
    const batch = batches.find(b => b.id === batchId);
    if (batch) {
      setFormData(prev => ({
        ...prev,
        batch_id: batchId,
        species: batch.species
      }));
    }
  };

  const handleSubmit = () => {
    distributeMutation.mutate(formData);
  };

  const today = distributions.filter(d => d.distribution_date === new Date().toISOString().split('T')[0]);
  const thisWeek = distributions.filter(d => {
    const distDate = new Date(d.distribution_date);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return distDate >= weekAgo;
  });

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Distribution</h1>
            <p className="text-gray-600 mt-1">Track seedling distribution</p>
          </div>

          <Button 
            size="lg"
            onClick={() => setShowDistributeDialog(true)}
            className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 shadow-lg"
          >
            <TruckIcon className="w-5 h-5 mr-2" />
            Distribute Seedlings
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-orange-600">{today.length}</div>
              <div className="text-xs text-gray-600 mt-1">Today</div>
            </CardContent>
          </Card>
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-blue-600">{thisWeek.length}</div>
              <div className="text-xs text-gray-600 mt-1">This Week</div>
            </CardContent>
          </Card>
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-green-600">
                {distributions.reduce((sum, d) => sum + d.quantity_distributed, 0)}
              </div>
              <div className="text-xs text-gray-600 mt-1">Total Distributed</div>
            </CardContent>
          </Card>
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-2xl font-bold text-purple-600">
                {batches.filter(b => b.status === 'Ready').length}
              </div>
              <div className="text-xs text-gray-600 mt-1">Ready Batches</div>
            </CardContent>
          </Card>
        </div>

        {/* Distribution Records */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
          </div>
        ) : distributions.length === 0 ? (
          <Card className="shadow-lg border-none">
            <CardContent className="py-12 text-center">
              <TruckIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No distributions yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {distributions.map((dist) => (
                <motion.div
                  key={dist.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <Card className="shadow-lg border-none hover:shadow-xl transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row gap-6">
                        {dist.distribution_photo_url && (
                          <div className="w-full md:w-48 h-32 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                            <img 
                              src={dist.distribution_photo_url} 
                              alt="Distribution" 
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1 space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-bold text-lg text-gray-900">{dist.species}</h3>
                              <p className="text-sm text-gray-500">{dist.distribution_id}</p>
                            </div>
                            <Badge className="bg-green-100 text-green-700 border-green-200">
                              {dist.quantity_distributed} seedlings
                            </Badge>
                          </div>
                          <div className="grid md:grid-cols-2 gap-3 text-sm">
                            <div>
                              <span className="text-gray-500">Recipient:</span>
                              <span className="ml-2 font-medium">{dist.recipient_name}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">Contact:</span>
                              <span className="ml-2 font-medium">{dist.recipient_contact}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">Released by:</span>
                              <span className="ml-2 font-medium">{dist.releasing_officer}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">Date:</span>
                              <span className="ml-2 font-medium">
                                {new Date(dist.distribution_date).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          {dist.next_monitoring_date && (
                            <div className="flex items-center gap-2 text-sm bg-blue-50 border border-blue-200 rounded-lg p-2">
                              <Calendar className="w-4 h-4 text-blue-600" />
                              <span className="text-blue-700">
                                Next monitoring: {new Date(dist.next_monitoring_date).toLocaleDateString()}
                              </span>
                            </div>
                          )}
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

      {/* Distribute Dialog */}
      <Dialog open={showDistributeDialog} onOpenChange={setShowDistributeDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Distribute Seedlings</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Distribution Date</Label>
                <Input 
                  type="date"
                  value={formData.distribution_date}
                  onChange={(e) => setFormData({...formData, distribution_date: e.target.value})}
                />
              </div>
              <div>
                <Label>Select Batch *</Label>
                <Select value={formData.batch_id} onValueChange={handleBatchSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose batch" />
                  </SelectTrigger>
                  <SelectContent>
                    {batches.map(batch => (
                      <SelectItem key={batch.id} value={batch.id}>
                        {batch.species} - {batch.batch_id} ({batch.quantity_current} available)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>Link to Request (Optional)</Label>
              <Select value={formData.request_id} onValueChange={(value) => setFormData({...formData, request_id: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a request" />
                </SelectTrigger>
                <SelectContent>
                  {requests.map(req => (
                    <SelectItem key={req.id} value={req.id}>
                      {req.requester_name} - {req.request_id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Species</Label>
                <Input 
                  value={formData.species}
                  onChange={(e) => setFormData({...formData, species: e.target.value})}
                  placeholder="Auto-filled from batch"
                />
              </div>
              <div>
                <Label>Quantity to Distribute *</Label>
                <Input 
                  type="number"
                  value={formData.quantity_distributed}
                  onChange={(e) => setFormData({...formData, quantity_distributed: parseInt(e.target.value) || 0})}
                  placeholder="0"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Recipient Name *</Label>
                <Input 
                  value={formData.recipient_name}
                  onChange={(e) => setFormData({...formData, recipient_name: e.target.value})}
                  placeholder="Full name"
                />
              </div>
              <div>
                <Label>Recipient Contact *</Label>
                <Input 
                  value={formData.recipient_contact}
                  onChange={(e) => setFormData({...formData, recipient_contact: e.target.value})}
                  placeholder="Phone or email"
                />
              </div>
            </div>

            <div>
              <Label>Releasing Officer *</Label>
              <Input 
                value={formData.releasing_officer}
                onChange={(e) => setFormData({...formData, releasing_officer: e.target.value})}
                placeholder="Your name"
              />
            </div>

            <div>
              <Label>Take Distribution Photo</Label>
              <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-orange-300 rounded-xl cursor-pointer bg-orange-50 hover:bg-orange-100 transition-colors mt-2">
                {uploading ? (
                  <div className="flex flex-col items-center">
                    <Loader2 className="w-12 h-12 text-orange-600 animate-spin mb-3" />
                    <p className="text-sm text-gray-600">Uploading...</p>
                  </div>
                ) : formData.distribution_photo_url ? (
                  <div className="w-full h-full p-2">
                    <img 
                      src={formData.distribution_photo_url} 
                      alt="Distribution" 
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <Camera className="w-12 h-12 text-orange-600 mb-3" />
                    <p className="text-sm font-medium">Tap to Take Photo</p>
                  </div>
                )}
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoCapture}
                />
              </label>
            </div>

            <div>
              <Label>Next Monitoring Date</Label>
              <Input 
                type="date"
                value={formData.next_monitoring_date}
                onChange={(e) => setFormData({...formData, next_monitoring_date: e.target.value})}
              />
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea 
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Additional notes..."
                rows={3}
              />
            </div>

            <Button 
              onClick={handleSubmit}
              disabled={distributeMutation.isPending || !formData.batch_id || !formData.quantity_distributed}
              className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700"
              size="lg"
            >
              {distributeMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Complete Distribution
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}