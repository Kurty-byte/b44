import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, User, Phone, MapPin, Package, Loader2, Calendar, Building } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Requests() {
  const [showNewRequestDialog, setShowNewRequestDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  const queryClient = useQueryClient();

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['requests'],
    queryFn: () => base44.entities.SeedlingRequest.list('-created_date')
  });

  const [formData, setFormData] = useState({
    requester_name: '',
    requester_email: '',
    requester_phone: '',
    organization: '',
    planting_location: '',
    purpose: '',
    request_date: new Date().toISOString().split('T')[0],
    preferred_pickup_date: '',
    requested_species: [{ species: '', quantity: 0 }]
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.SeedlingRequest.create({
      ...data,
      request_id: `REQ-${Date.now()}`,
      status: 'Pending Site Validation'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      setShowNewRequestDialog(false);
      resetForm();
    }
  });

  const resetForm = () => {
    setFormData({
      requester_name: '',
      requester_email: '',
      requester_phone: '',
      organization: '',
      planting_location: '',
      purpose: '',
      request_date: new Date().toISOString().split('T')[0],
      preferred_pickup_date: '',
      requested_species: [{ species: '', quantity: 0 }]
    });
  };

  const addSpeciesRow = () => {
    setFormData({
      ...formData,
      requested_species: [...formData.requested_species, { species: '', quantity: 0 }]
    });
  };

  const updateSpecies = (index, field, value) => {
    const updated = [...formData.requested_species];
    updated[index][field] = field === 'quantity' ? parseInt(value) || 0 : value;
    setFormData({ ...formData, requested_species: updated });
  };

  const handleSubmit = () => {
    createMutation.mutate(formData);
  };

  const getStatusColor = (status) => {
    const colors = {
      'Pending Site Validation': 'bg-yellow-100 text-yellow-700 border-yellow-200',
      'Site Approved': 'bg-green-100 text-green-700 border-green-200',
      'Site Rejected': 'bg-red-100 text-red-700 border-red-200',
      'Ready for Distribution': 'bg-blue-100 text-blue-700 border-blue-200',
      'Distributed': 'bg-purple-100 text-purple-700 border-purple-200',
      'Cancelled': 'bg-gray-100 text-gray-700 border-gray-200'
    };
    return colors[status] || colors['Pending Site Validation'];
  };

  const pendingValidation = requests.filter(r => r.status === 'Pending Site Validation');
  const approved = requests.filter(r => r.status === 'Site Approved' || r.status === 'Ready for Distribution');
  const completed = requests.filter(r => r.status === 'Distributed');

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Seedling Requests</h1>
            <p className="text-gray-600 mt-1">Manage beneficiary requests</p>
          </div>

          <Dialog open={showNewRequestDialog} onOpenChange={setShowNewRequestDialog}>
            <DialogTrigger asChild>
              <Button 
                size="lg"
                className="bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 shadow-lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                New Request
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-2xl">New Seedling Request</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Requester Name *</Label>
                    <Input 
                      placeholder="Full name"
                      value={formData.requester_name}
                      onChange={(e) => setFormData({...formData, requester_name: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label>Email *</Label>
                    <Input 
                      type="email"
                      placeholder="email@example.com"
                      value={formData.requester_email}
                      onChange={(e) => setFormData({...formData, requester_email: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Phone Number</Label>
                    <Input 
                      placeholder="+1234567890"
                      value={formData.requester_phone}
                      onChange={(e) => setFormData({...formData, requester_phone: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label>Organization (Optional)</Label>
                    <Input 
                      placeholder="Organization name"
                      value={formData.organization}
                      onChange={(e) => setFormData({...formData, organization: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <Label>Planting Location *</Label>
                  <Input 
                    placeholder="Address or location description"
                    value={formData.planting_location}
                    onChange={(e) => setFormData({...formData, planting_location: e.target.value})}
                  />
                </div>

                <div>
                  <Label>Purpose of Planting</Label>
                  <Textarea 
                    placeholder="e.g., Reforestation, Landscaping, Community project..."
                    value={formData.purpose}
                    onChange={(e) => setFormData({...formData, purpose: e.target.value})}
                    rows={3}
                  />
                </div>

                <div>
                  <Label>Requested Species & Quantities</Label>
                  <div className="space-y-2 mt-2">
                    {formData.requested_species.map((item, index) => (
                      <div key={index} className="flex gap-2">
                        <Input 
                          placeholder="Species name"
                          value={item.species}
                          onChange={(e) => updateSpecies(index, 'species', e.target.value)}
                          className="flex-1"
                        />
                        <Input 
                          type="number"
                          placeholder="Qty"
                          value={item.quantity || ''}
                          onChange={(e) => updateSpecies(index, 'quantity', e.target.value)}
                          className="w-24"
                        />
                      </div>
                    ))}
                    <Button 
                      type="button"
                      variant="outline" 
                      size="sm"
                      onClick={addSpeciesRow}
                      className="w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Species
                    </Button>
                  </div>
                </div>

                <div>
                  <Label>Preferred Pickup Date</Label>
                  <Input 
                    type="date"
                    value={formData.preferred_pickup_date}
                    onChange={(e) => setFormData({...formData, preferred_pickup_date: e.target.value})}
                  />
                </div>

                <Button 
                  onClick={handleSubmit}
                  disabled={createMutation.isPending || !formData.requester_name || !formData.requester_email}
                  className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700"
                  size="lg"
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Package className="w-5 h-5 mr-2" />
                      Submit Request
                    </>
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-3xl font-bold text-yellow-600">{pendingValidation.length}</div>
              <div className="text-sm text-gray-600 mt-1">Pending Validation</div>
            </CardContent>
          </Card>
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-3xl font-bold text-green-600">{approved.length}</div>
              <div className="text-sm text-gray-600 mt-1">Approved</div>
            </CardContent>
          </Card>
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-3xl font-bold text-purple-600">{completed.length}</div>
              <div className="text-sm text-gray-600 mt-1">Completed</div>
            </CardContent>
          </Card>
        </div>

        {/* Requests List */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
          </div>
        ) : requests.length === 0 ? (
          <Card className="shadow-lg border-none">
            <CardContent className="py-12 text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No requests yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            <AnimatePresence>
              {requests.map((request) => (
                <motion.div
                  key={request.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <Card 
                    className="shadow-lg border-none hover:shadow-xl transition-shadow cursor-pointer"
                    onClick={() => setSelectedRequest(request)}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{request.requester_name}</CardTitle>
                          <p className="text-sm text-gray-500 mt-1">{request.request_id}</p>
                        </div>
                        <Badge className={getStatusColor(request.status)}>
                          {request.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        {request.organization && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <Building className="w-4 h-4" />
                            {request.organization}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-gray-600">
                          <MapPin className="w-4 h-4" />
                          {request.planting_location}
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Phone className="w-4 h-4" />
                          {request.requester_phone || request.requester_email}
                        </div>
                        {request.preferred_pickup_date && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4" />
                            Preferred: {new Date(request.preferred_pickup_date).toLocaleDateString()}
                          </div>
                        )}
                        <div className="pt-2 border-t mt-3">
                          <p className="text-xs font-medium text-gray-500 mb-1">Requested Species:</p>
                          {request.requested_species?.map((item, idx) => (
                            <div key={idx} className="text-xs text-gray-700">
                              • {item.species}: {item.quantity} seedlings
                            </div>
                          ))}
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

      {/* Request Details Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Request Details</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-xl p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-lg">{selectedRequest.requester_name}</h3>
                    <p className="text-sm text-gray-600">{selectedRequest.request_id}</p>
                  </div>
                  <Badge className={getStatusColor(selectedRequest.status)}>
                    {selectedRequest.status}
                  </Badge>
                </div>
                <div className="grid md:grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-gray-500">Email</p>
                    <p className="font-medium">{selectedRequest.requester_email}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Phone</p>
                    <p className="font-medium">{selectedRequest.requester_phone || 'N/A'}</p>
                  </div>
                  {selectedRequest.organization && (
                    <div className="md:col-span-2">
                      <p className="text-gray-500">Organization</p>
                      <p className="font-medium">{selectedRequest.organization}</p>
                    </div>
                  )}
                  <div className="md:col-span-2">
                    <p className="text-gray-500">Planting Location</p>
                    <p className="font-medium">{selectedRequest.planting_location}</p>
                  </div>
                  {selectedRequest.purpose && (
                    <div className="md:col-span-2">
                      <p className="text-gray-500">Purpose</p>
                      <p className="font-medium">{selectedRequest.purpose}</p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Requested Species</h4>
                <div className="space-y-2">
                  {selectedRequest.requested_species?.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">{item.species}</span>
                      <Badge variant="outline">{item.quantity} seedlings</Badge>
                    </div>
                  ))}
                </div>
              </div>

              {selectedRequest.admin_notes && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm font-medium text-gray-700 mb-1">Admin Notes</p>
                  <p className="text-sm text-gray-600">{selectedRequest.admin_notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}