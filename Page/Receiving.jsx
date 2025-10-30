import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Camera, Package, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Receiving() {
  const [uploading, setUploading] = useState(false);
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: batches = [], isLoading } = useQuery({
    queryKey: ['batches'],
    queryFn: () => base44.entities.SeedlingBatch.list('-created_date')
  });

  const [formData, setFormData] = useState({
    date_received: new Date().toISOString().split('T')[0],
    quantity_received: '',
    source_location: '',
    delivered_by: '',
    sample_photo_url: '',
    notes: ''
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      // Generate batch code: BATCH-YYYYMMDD-###
      const today = new Date();
      const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
      const todayBatches = batches.filter(b => b.batch_code?.startsWith(`BATCH-${dateStr}`));
      const sequence = String(todayBatches.length + 1).padStart(3, '0');
      const batchCode = `BATCH-${dateStr}-${sequence}`;

      return base44.entities.SeedlingBatch.create({
        ...data,
        batch_code: batchCode,
        status: 'Pending Initial Inventory',
        registered_by: user.email
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['batches'] });
      resetForm();
    }
  });

  const resetForm = () => {
    setFormData({
      date_received: new Date().toISOString().split('T')[0],
      quantity_received: '',
      source_location: '',
      delivered_by: '',
      sample_photo_url: '',
      notes: ''
    });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, sample_photo_url: file_url }));
    } catch (error) {
      console.error("Upload error:", error);
      alert('Failed to upload photo. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = () => {
    // Validation
    if (!formData.quantity_received || formData.quantity_received <= 0) {
      alert('Please enter a valid quantity (greater than 0)');
      return;
    }
    if (!formData.source_location || !formData.delivered_by) {
      alert('Please fill in all required fields');
      return;
    }
    if (!formData.sample_photo_url) {
      alert('Please upload a photo of the seedlings');
      return;
    }

    createMutation.mutate(formData);
  };

  const pendingBatches = batches.filter(b => b.status === 'Pending Initial Inventory');
  const recentBatches = batches.slice(0, 10);

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">📦 Receiving Wildlings</h1>
          <p className="text-gray-600 mt-1">Register new seedling deliveries</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Card className="shadow-lg border-none bg-gradient-to-br from-blue-500 to-cyan-600 text-white">
            <CardContent className="pt-6 text-center">
              <Package className="w-10 h-10 mx-auto mb-2 opacity-80" />
              <div className="text-3xl font-bold">{batches.length}</div>
              <div className="text-xs opacity-90 mt-1">Total Batches</div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none bg-gradient-to-br from-orange-500 to-red-600 text-white">
            <CardContent className="pt-6 text-center">
              <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-80" />
              <div className="text-3xl font-bold">{pendingBatches.length}</div>
              <div className="text-xs opacity-90 mt-1">Pending Inventory</div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none bg-gradient-to-br from-green-500 to-emerald-600 text-white">
            <CardContent className="pt-6 text-center">
              <CheckCircle className="w-10 h-10 mx-auto mb-2 opacity-80" />
              <div className="text-3xl font-bold">
                {batches.reduce((sum, b) => sum + (b.quantity_received || 0), 0)}
              </div>
              <div className="text-xs opacity-90 mt-1">Total Received</div>
            </CardContent>
          </Card>
        </div>

        {/* Registration Form */}
        <Card className="shadow-xl border-none">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b">
            <CardTitle className="text-2xl">Register New Batch</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-lg font-semibold">Date Received *</Label>
                  <Input 
                    type="date"
                    value={formData.date_received}
                    onChange={(e) => setFormData({...formData, date_received: e.target.value})}
                    className="mt-2 h-12 text-lg"
                  />
                </div>

                <div>
                  <Label className="text-lg font-semibold">Number of Wildlings *</Label>
                  <Input 
                    type="number"
                    placeholder="e.g., 500"
                    value={formData.quantity_received}
                    onChange={(e) => setFormData({...formData, quantity_received: parseInt(e.target.value) || 0})}
                    className="mt-2 h-12 text-lg"
                  />
                  <p className="text-sm text-gray-500 mt-1">Must be greater than 0</p>
                </div>
              </div>

              <div>
                <Label className="text-lg font-semibold">Source/Location *</Label>
                <Input 
                  placeholder="Where did these wildlings come from?"
                  value={formData.source_location}
                  onChange={(e) => setFormData({...formData, source_location: e.target.value})}
                  className="mt-2 h-12 text-lg"
                />
              </div>

              <div>
                <Label className="text-lg font-semibold">Delivered By *</Label>
                <Input 
                  placeholder="Name of person/organization who delivered"
                  value={formData.delivered_by}
                  onChange={(e) => setFormData({...formData, delivered_by: e.target.value})}
                  className="mt-2 h-12 text-lg"
                />
              </div>

              <div>
                <Label className="text-lg font-semibold">Photo of Seedlings *</Label>
                <div className="mt-2">
                  <label className="flex flex-col items-center justify-center w-full h-64 border-4 border-dashed border-green-300 rounded-2xl cursor-pointer bg-green-50 hover:bg-green-100 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      {uploading ? (
                        <>
                          <Loader2 className="w-16 h-16 text-green-600 animate-spin mb-3" />
                          <p className="text-lg text-gray-600">Uploading photo...</p>
                        </>
                      ) : formData.sample_photo_url ? (
                        <>
                          <img 
                            src={formData.sample_photo_url} 
                            alt="Sample" 
                            className="w-full h-56 object-cover rounded-lg"
                          />
                          <p className="text-sm text-green-600 mt-2 font-semibold">✓ Photo uploaded successfully</p>
                        </>
                      ) : (
                        <>
                          <Camera className="w-16 h-16 text-green-600 mb-3" />
                          <p className="text-xl text-gray-700 font-semibold">Take Photo or Upload</p>
                          <p className="text-sm text-gray-500 mt-2">Required for documentation</p>
                          <p className="text-xs text-gray-400 mt-1">Max size: 5MB</p>
                        </>
                      )}
                    </div>
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoUpload}
                    />
                  </label>
                </div>
              </div>

              <div>
                <Label className="text-lg font-semibold">Notes (Optional)</Label>
                <Textarea 
                  placeholder="Any additional information..."
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  rows={3}
                  className="mt-2 text-lg"
                />
              </div>

              <Button 
                onClick={handleSubmit}
                disabled={createMutation.isPending}
                className="w-full h-16 text-xl bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg"
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                    Registering Batch...
                  </>
                ) : (
                  <>
                    <Package className="w-6 h-6 mr-2" />
                    Register Batch
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Batches */}
        <Card className="shadow-xl border-none">
          <CardHeader className="bg-gradient-to-r from-gray-50 to-slate-50 border-b">
            <CardTitle className="text-2xl">Recent Batches</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-green-600" />
              </div>
            ) : recentBatches.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">No batches registered yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {recentBatches.map((batch) => (
                    <motion.div
                      key={batch.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <Card className={`border-2 ${
                        batch.status === 'Pending Initial Inventory' 
                          ? 'border-orange-200 bg-orange-50' 
                          : 'border-green-200 bg-green-50'
                      }`}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <h3 className="font-bold text-lg text-gray-900">{batch.batch_code}</h3>
                                <Badge className={
                                  batch.status === 'Pending Initial Inventory'
                                    ? 'bg-orange-600 text-white'
                                    : 'bg-green-600 text-white'
                                }>
                                  {batch.status}
                                </Badge>
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                <div>
                                  <p className="text-gray-600">Quantity</p>
                                  <p className="font-bold text-lg">{batch.quantity_received}</p>
                                </div>
                                <div>
                                  <p className="text-gray-600">Source</p>
                                  <p className="font-semibold truncate">{batch.source_location}</p>
                                </div>
                                <div>
                                  <p className="text-gray-600">Delivered by</p>
                                  <p className="font-semibold truncate">{batch.delivered_by}</p>
                                </div>
                                <div>
                                  <p className="text-gray-600">Date</p>
                                  <p className="font-semibold">{new Date(batch.date_received).toLocaleDateString()}</p>
                                </div>
                              </div>
                            </div>
                            {batch.sample_photo_url && (
                              <div className="w-24 h-24 rounded-lg overflow-hidden shrink-0">
                                <img 
                                  src={batch.sample_photo_url} 
                                  alt="Batch sample" 
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}