import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapPin, Camera, Loader2, CheckCircle, AlertTriangle, Navigation } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Monitoring() {
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [showVisitDialog, setShowVisitDialog] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [gpsCoords, setGpsCoords] = useState('');
  const [user, setUser] = useState(null);

  const queryClient = useQueryClient();

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    
    // Get GPS coordinates
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setGpsCoords(`${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`);
        },
        (error) => console.log("GPS error:", error)
      );
    }
  }, []);

  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['visits'],
    queryFn: () => base44.entities.SiteMonitoring.list('-scheduled_date')
  });

  const { data: requests = [] } = useQuery({
    queryKey: ['requests'],
    queryFn: () => base44.entities.BeneficiaryRequest.list()
  });

  const [formData, setFormData] = useState({
    request_code: '',
    beneficiary_name: '',
    visit_number: 1,
    scheduled_date: new Date().toISOString().split('T')[0],
    actual_visit_date: new Date().toISOString().split('T')[0],
    site_photos: [],
    gps_coordinates: '',
    survival_count: '',
    total_planted: '',
    survival_rate: 0,
    visit_status: 'Completed',
    site_condition: 'Good',
    issues_found: [],
    replacement_recommended: false,
    blacklist_recommended: false,
    blacklist_reason: '',
    notes: ''
  });

  const completeMutation = useMutation({
    mutationFn: (data) => base44.entities.SiteMonitoring.create({
      ...data,
      monitored_by: user.email,
      gps_coordinates: gpsCoords
    }),
    onSuccess: async (newVisit) => {
      queryClient.invalidateQueries({ queryKey: ['visits'] });
      
      // Check if we need to blacklist beneficiary
      if (newVisit.data.blacklist_recommended && newVisit.data.request_code) {
        const request = requests.find(r => r.request_code === newVisit.data.request_code);
        if (request) {
          await base44.entities.BeneficiaryRequest.update(request.id, {
            is_blacklisted: true,
            blacklist_reason: newVisit.data.blacklist_reason,
            status: 'Monitoring'
          });
          queryClient.invalidateQueries({ queryKey: ['requests'] });
        }
      }
      
      setShowVisitDialog(false);
      resetForm();
    }
  });

  const resetForm = () => {
    setFormData({
      request_code: '',
      beneficiary_name: '',
      visit_number: 1,
      scheduled_date: new Date().toISOString().split('T')[0],
      actual_visit_date: new Date().toISOString().split('T')[0],
      site_photos: [],
      gps_coordinates: '',
      survival_count: '',
      total_planted: '',
      survival_rate: 0,
      visit_status: 'Completed',
      site_condition: 'Good',
      issues_found: [],
      replacement_recommended: false,
      blacklist_recommended: false,
      blacklist_reason: '',
      notes: ''
    });
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    try {
      const uploadPromises = files.map(file => 
        base44.integrations.Core.UploadFile({ file })
      );
      const results = await Promise.all(uploadPromises);
      const urls = results.map(r => r.file_url);
      setFormData(prev => ({
        ...prev,
        site_photos: [...prev.site_photos, ...urls]
      }));
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleRequestSelect = (requestCode) => {
    const request = requests.find(r => r.request_code === requestCode);
    if (request) {
      const totalQuantity = request.requested_species?.reduce((sum, s) => sum + s.quantity, 0) || 0;
      setFormData(prev => ({
        ...prev,
        request_code: requestCode,
        beneficiary_name: request.beneficiary_name,
        total_planted: totalQuantity
      }));
    }
  };

  // Calculate survival rate when counts change
  React.useEffect(() => {
    if (formData.survival_count && formData.total_planted) {
      const rate = ((formData.survival_count / formData.total_planted) * 100).toFixed(1);
      setFormData(prev => ({ ...prev, survival_rate: parseFloat(rate) }));
      
      // Auto-recommend blacklist if survival < 50%
      if (parseFloat(rate) < 50) {
        setFormData(prev => ({
          ...prev,
          blacklist_recommended: true,
          blacklist_reason: `Low survival rate: ${rate}%. Recommended for blacklist review.`
        }));
      }
    }
  }, [formData.survival_count, formData.total_planted]);

  const handleIssueToggle = (issue) => {
    setFormData(prev => ({
      ...prev,
      issues_found: prev.issues_found.includes(issue)
        ? prev.issues_found.filter(i => i !== issue)
        : [...prev.issues_found, issue]
    }));
  };

  const handleSubmit = () => {
    if (!formData.request_code || !formData.survival_count || formData.site_photos.length === 0) {
      alert('Please fill in all required fields and upload at least one photo');
      return;
    }
    
    completeMutation.mutate(formData);
  };

  const scheduledVisits = visits.filter(v => v.visit_status === 'Scheduled' || v.visit_status === 'Confirmed');
  const completedVisits = visits.filter(v => v.visit_status === 'Completed');
  const failedVisits = visits.filter(v => v.visit_status === 'Failed' || v.visit_status === 'Not Planted');

  const getStatusColor = (status) => {
    if (status === 'Completed') return 'bg-green-100 text-green-700 border-green-200';
    if (status === 'Scheduled' || status === 'Confirmed') return 'bg-blue-100 text-blue-700 border-blue-200';
    if (status === 'Failed' || status === 'Not Planted') return 'bg-red-100 text-red-700 border-red-200';
    return 'bg-gray-100 text-gray-700 border-gray-200';
  };

  const getConditionColor = (condition) => {
    if (condition === 'Excellent' || condition === 'Good') return 'text-green-600';
    if (condition === 'Fair') return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">📍 Site Monitoring</h1>
            <p className="text-gray-600 mt-1">Post-planting field visits</p>
          </div>
          <Button 
            size="lg"
            onClick={() => setShowVisitDialog(true)}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 shadow-lg"
          >
            <MapPin className="w-5 h-5 mr-2" />
            Log Site Visit
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-3xl font-bold text-blue-600">{scheduledVisits.length}</div>
              <div className="text-sm text-gray-600 mt-1">Scheduled</div>
            </CardContent>
          </Card>
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-3xl font-bold text-green-600">{completedVisits.length}</div>
              <div className="text-sm text-gray-600 mt-1">Completed</div>
            </CardContent>
          </Card>
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-3xl font-bold text-red-600">{failedVisits.length}</div>
              <div className="text-sm text-gray-600 mt-1">Failed/Not Planted</div>
            </CardContent>
          </Card>
          <Card className="shadow-lg border-none">
            <CardContent className="pt-6 text-center">
              <div className="text-3xl font-bold text-purple-600">
                {completedVisits.length > 0 
                  ? (completedVisits.reduce((sum, v) => sum + (v.survival_rate || 0), 0) / completedVisits.length).toFixed(1)
                  : 0}%
              </div>
              <div className="text-sm text-gray-600 mt-1">Avg Survival</div>
            </CardContent>
          </Card>
        </div>

        {/* Visit Records */}
        <Card className="shadow-xl border-none">
          <CardHeader className="bg-gradient-to-r from-cyan-50 to-blue-50 border-b">
            <CardTitle className="text-2xl">Monitoring Records</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-cyan-600" />
              </div>
            ) : visits.length === 0 ? (
              <div className="text-center py-12">
                <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">No site visits logged yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence>
                  {visits.map((visit) => (
                    <motion.div
                      key={visit.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <Card 
                        className="border-2 hover:shadow-lg transition-shadow cursor-pointer"
                        onClick={() => setSelectedVisit(visit)}
                      >
                        <CardContent className="p-4">
                          <div className="flex flex-col md:flex-row gap-4">
                            {/* Visit Info */}
                            <div className="flex-1">
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h3 className="font-bold text-lg">{visit.beneficiary_name}</h3>
                                  <p className="text-sm text-gray-600">{visit.request_code}</p>
                                </div>
                                <Badge className={getStatusColor(visit.visit_status)}>
                                  {visit.visit_status}
                                </Badge>
                              </div>
                              
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                <div>
                                  <p className="text-gray-600">Visit #</p>
                                  <p className="font-semibold">{visit.visit_number}</p>
                                </div>
                                <div>
                                  <p className="text-gray-600">Date</p>
                                  <p className="font-semibold">
                                    {visit.actual_visit_date 
                                      ? new Date(visit.actual_visit_date).toLocaleDateString()
                                      : new Date(visit.scheduled_date).toLocaleDateString()}
                                  </p>
                                </div>
                                {visit.survival_rate !== undefined && (
                                  <div>
                                    <p className="text-gray-600">Survival Rate</p>
                                    <p className={`font-bold text-lg ${
                                      visit.survival_rate >= 80 ? 'text-green-600' :
                                      visit.survival_rate >= 50 ? 'text-yellow-600' : 'text-red-600'
                                    }`}>
                                      {visit.survival_rate}%
                                    </p>
                                  </div>
                                )}
                                {visit.site_condition && (
                                  <div>
                                    <p className="text-gray-600">Condition</p>
                                    <p className={`font-semibold ${getConditionColor(visit.site_condition)}`}>
                                      {visit.site_condition}
                                    </p>
                                  </div>
                                )}
                              </div>

                              {visit.blacklist_recommended && (
                                <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-lg">
                                  <p className="text-sm text-red-700 font-semibold">
                                    ⚠️ Blacklist Recommended: {visit.blacklist_reason}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Photos */}
                            {visit.site_photos && visit.site_photos.length > 0 && (
                              <div className="flex gap-2">
                                {visit.site_photos.slice(0, 3).map((photo, idx) => (
                                  <div key={idx} className="w-20 h-20 rounded-lg overflow-hidden">
                                    <img 
                                      src={photo} 
                                      alt={`Site photo ${idx + 1}`}
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                ))}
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

      {/* Log Visit Dialog */}
      <Dialog open={showVisitDialog} onOpenChange={setShowVisitDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Log Site Visit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-lg font-semibold">Select Request *</Label>
              <Select value={formData.request_code} onValueChange={handleRequestSelect}>
                <SelectTrigger className="mt-2 h-12">
                  <SelectValue placeholder="Choose a beneficiary request" />
                </SelectTrigger>
                <SelectContent>
                  {requests.filter(r => r.status === 'Released' || r.status === 'Monitoring').map(req => (
                    <SelectItem key={req.id} value={req.request_code}>
                      {req.beneficiary_name} - {req.request_code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {gpsCoords && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-semibold text-blue-900">GPS Location Captured</p>
                    <p className="text-xs text-blue-700">{gpsCoords}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Visit Number</Label>
                <Input 
                  type="number"
                  value={formData.visit_number}
                  onChange={(e) => setFormData({...formData, visit_number: parseInt(e.target.value) || 1})}
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Visit Date</Label>
                <Input 
                  type="date"
                  value={formData.actual_visit_date}
                  onChange={(e) => setFormData({...formData, actual_visit_date: e.target.value})}
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <Label className="text-lg font-semibold">Site Photos * (Multiple)</Label>
              <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-cyan-300 rounded-xl cursor-pointer bg-cyan-50 hover:bg-cyan-100 transition-colors mt-2">
                {uploading ? (
                  <div className="flex flex-col items-center">
                    <Loader2 className="w-12 h-12 text-cyan-600 animate-spin mb-3" />
                    <p className="text-sm text-gray-600">Uploading photos...</p>
                  </div>
                ) : formData.site_photos.length > 0 ? (
                  <div className="w-full p-4">
                    <div className="grid grid-cols-3 gap-2">
                      {formData.site_photos.map((photo, idx) => (
                        <img 
                          key={idx}
                          src={photo} 
                          alt={`Site ${idx + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                      ))}
                    </div>
                    <p className="text-sm text-cyan-600 text-center mt-2">✓ {formData.site_photos.length} photo(s) uploaded</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <Camera className="w-12 h-12 text-cyan-600 mb-3" />
                    <p className="text-base font-medium">Tap to Take Photos</p>
                    <p className="text-xs text-gray-500 mt-1">Multiple photos required</p>
                  </div>
                )}
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*"
                  multiple
                  capture="environment"
                  onChange={handlePhotoUpload}
                />
              </label>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <Label>Seedlings Surviving *</Label>
                <Input 
                  type="number"
                  value={formData.survival_count}
                  onChange={(e) => setFormData({...formData, survival_count: parseInt(e.target.value) || 0})}
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Total Planted</Label>
                <Input 
                  type="number"
                  value={formData.total_planted}
                  onChange={(e) => setFormData({...formData, total_planted: parseInt(e.target.value) || 0})}
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Survival Rate</Label>
                <div className="mt-2 h-10 bg-gray-100 rounded-md flex items-center justify-center">
                  <span className={`text-2xl font-bold ${
                    formData.survival_rate >= 80 ? 'text-green-600' :
                    formData.survival_rate >= 50 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {formData.survival_rate}%
                  </span>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Visit Status</Label>
                <Select value={formData.visit_status} onValueChange={(value) => setFormData({...formData, visit_status: value})}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Failed">Failed</SelectItem>
                    <SelectItem value="Not Planted">Not Planted</SelectItem>
                    <SelectItem value="No Response">No Response</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Site Condition</Label>
                <Select value={formData.site_condition} onValueChange={(value) => setFormData({...formData, site_condition: value})}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Excellent">Excellent</SelectItem>
                    <SelectItem value="Good">Good</SelectItem>
                    <SelectItem value="Fair">Fair</SelectItem>
                    <SelectItem value="Poor">Poor</SelectItem>
                    <SelectItem value="Failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-lg font-semibold mb-2 block">Issues Found</Label>
              <div className="grid md:grid-cols-2 gap-3">
                {['Not Planted', 'Planted Elsewhere', 'Poor Care', 'Disease', 'Pest', 'Drought', 'No Issues'].map((issue) => (
                  <div key={issue} className="flex items-center space-x-2">
                    <Checkbox 
                      id={issue}
                      checked={formData.issues_found.includes(issue)}
                      onCheckedChange={() => handleIssueToggle(issue)}
                    />
                    <label htmlFor={issue} className="text-sm font-medium cursor-pointer">
                      {issue}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="replacement"
                  checked={formData.replacement_recommended}
                  onCheckedChange={(checked) => setFormData({...formData, replacement_recommended: checked})}
                />
                <label htmlFor="replacement" className="text-sm font-medium cursor-pointer">
                  Recommend Replacement
                </label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="blacklist"
                  checked={formData.blacklist_recommended}
                  onCheckedChange={(checked) => setFormData({...formData, blacklist_recommended: checked})}
                />
                <label htmlFor="blacklist" className="text-sm font-medium cursor-pointer text-red-600">
                  Recommend Blacklist
                </label>
              </div>
            </div>

            {formData.blacklist_recommended && (
              <div>
                <Label>Blacklist Reason</Label>
                <Textarea 
                  value={formData.blacklist_reason}
                  onChange={(e) => setFormData({...formData, blacklist_reason: e.target.value})}
                  placeholder="Explain why this beneficiary should be blacklisted..."
                  rows={2}
                  className="mt-2"
                />
              </div>
            )}

            <div>
              <Label>Notes</Label>
              <Textarea 
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Additional observations..."
                rows={3}
                className="mt-2"
              />
            </div>

            <Button 
              onClick={handleSubmit}
              disabled={completeMutation.isPending}
              className="w-full h-14 text-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700"
            >
              {completeMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Saving Visit...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Submit Site Visit
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}