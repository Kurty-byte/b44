import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Camera, Check, Clock, AlertCircle, MapPin, Loader2, CheckCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Tasks() {
  const [selectedTask, setSelectedTask] = useState(null);
  const [completionPhoto, setCompletionPhoto] = useState(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [gpsCoords, setGpsCoords] = useState("");

  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    
    // Get GPS coordinates
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setGpsCoords(`${position.coords.latitude}, ${position.coords.longitude}`);
        },
        (error) => console.log("GPS error:", error)
      );
    }
  }, []);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const user = await base44.auth.me();
      return base44.entities.Task.filter({ assigned_to: user.email }, '-due_date');
    }
  });

  const completeMutation = useMutation({
    mutationFn: async ({ taskId, data }) => {
      return base44.entities.Task.update(taskId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setSelectedTask(null);
      setCompletionPhoto(null);
      setCompletionNotes("");
    }
  });

  const handlePhotoCapture = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setCompletionPhoto(file_url);
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleCompleteTask = () => {
    if (!selectedTask || !completionPhoto) return;

    completeMutation.mutate({
      taskId: selectedTask.id,
      data: {
        status: 'Completed',
        completed_at: new Date().toISOString(),
        photo_url: completionPhoto,
        completion_notes: completionNotes,
        gps_coordinates: gpsCoords
      }
    });
  };

  const pendingTasks = tasks.filter(t => t.status === 'Pending' || t.status === 'In Progress');
  const completedTasks = tasks.filter(t => t.status === 'Completed');
  const lateTasks = tasks.filter(t => t.status === 'Late' || t.status === 'Missed');

  const getTaskColor = (task) => {
    if (task.status === 'Completed') return 'from-green-50 to-emerald-50 border-green-200';
    if (task.status === 'Late' || task.status === 'Missed') return 'from-red-50 to-rose-50 border-red-200';
    if (task.priority === 'Urgent') return 'from-red-50 to-orange-50 border-orange-200';
    if (task.priority === 'High') return 'from-orange-50 to-yellow-50 border-yellow-200';
    return 'from-blue-50 to-cyan-50 border-blue-200';
  };

  const getPriorityBadge = (priority) => {
    const colors = {
      'Urgent': 'bg-red-100 text-red-700 border-red-200',
      'High': 'bg-orange-100 text-orange-700 border-orange-200',
      'Medium': 'bg-blue-100 text-blue-700 border-blue-200',
      'Low': 'bg-gray-100 text-gray-700 border-gray-200'
    };
    return colors[priority] || colors['Medium'];
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">My Tasks</h1>
          <p className="text-gray-600 mt-1">Daily nursery care activities</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="shadow-lg border-none bg-gradient-to-br from-blue-500 to-cyan-600 text-white">
            <CardContent className="pt-6 text-center">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-80" />
              <div className="text-2xl font-bold">{pendingTasks.length}</div>
              <div className="text-xs opacity-90 mt-1">Pending</div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none bg-gradient-to-br from-green-500 to-emerald-600 text-white">
            <CardContent className="pt-6 text-center">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-80" />
              <div className="text-2xl font-bold">{completedTasks.length}</div>
              <div className="text-xs opacity-90 mt-1">Completed</div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-none bg-gradient-to-br from-red-500 to-rose-600 text-white">
            <CardContent className="pt-6 text-center">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-80" />
              <div className="text-2xl font-bold">{lateTasks.length}</div>
              <div className="text-xs opacity-90 mt-1">Late</div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Tasks */}
        {pendingTasks.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              Tasks Today
            </h2>
            <div className="space-y-3">
              <AnimatePresence>
                {pendingTasks.map((task) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                  >
                    <Card 
                      className={`shadow-lg border-2 bg-gradient-to-r ${getTaskColor(task)} cursor-pointer hover:shadow-xl transition-all`}
                      onClick={() => setSelectedTask(task)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className={getPriorityBadge(task.priority)}>
                                {task.priority}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {task.task_type}
                              </Badge>
                            </div>
                            <h3 className="font-bold text-lg text-gray-900">{task.title}</h3>
                            {task.description && (
                              <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                            )}
                            <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Due: {new Date(task.due_date).toLocaleDateString()}
                              </span>
                              {task.nursery_bed_id && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {task.nursery_bed_id}
                                </span>
                              )}
                            </div>
                          </div>
                          <Button 
                            size="lg"
                            className="bg-green-600 hover:bg-green-700 shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedTask(task);
                            }}
                          >
                            <Check className="w-5 h-5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Completed Tasks */}
        {completedTasks.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Completed
            </h2>
            <div className="space-y-3">
              {completedTasks.slice(0, 5).map((task) => (
                <Card key={task.id} className="shadow-md border-none bg-green-50">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{task.title}</h3>
                        <p className="text-sm text-gray-600 mt-1">{task.task_type}</p>
                        {task.completed_at && (
                          <p className="text-xs text-green-600 mt-2">
                            ✓ Completed {new Date(task.completed_at).toLocaleString()}
                          </p>
                        )}
                      </div>
                      <CheckCircle className="w-8 h-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-green-600" />
          </div>
        )}

        {!isLoading && tasks.length === 0 && (
          <Card className="shadow-lg border-none">
            <CardContent className="py-12 text-center">
              <CheckCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No tasks assigned yet</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Complete Task Dialog */}
      <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl">Complete Task</DialogTitle>
          </DialogHeader>
          {selectedTask && (
            <div className="space-y-4 py-4">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <h3 className="font-bold text-gray-900">{selectedTask.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{selectedTask.description}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Take Photo (Required)
                </label>
                <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-green-300 rounded-xl cursor-pointer bg-green-50 hover:bg-green-100 transition-colors">
                  {uploading ? (
                    <div className="flex flex-col items-center">
                      <Loader2 className="w-12 h-12 text-green-600 animate-spin mb-3" />
                      <p className="text-sm text-gray-600">Uploading photo...</p>
                    </div>
                  ) : completionPhoto ? (
                    <div className="w-full h-full p-2">
                      <img 
                        src={completionPhoto} 
                        alt="Task completion" 
                        className="w-full h-full object-cover rounded-lg"
                      />
                      <p className="text-xs text-green-600 text-center mt-2">✓ Photo uploaded</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <Camera className="w-16 h-16 text-green-600 mb-3" />
                      <p className="text-base font-medium text-gray-700">Tap to Take Photo</p>
                      <p className="text-xs text-gray-500 mt-1">Photo evidence required</p>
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
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <Textarea 
                  placeholder="Any observations or issues..."
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  rows={3}
                />
              </div>

              {gpsCoords && (
                <p className="text-xs text-gray-500 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  Location: {gpsCoords}
                </p>
              )}

              <Button 
                onClick={handleCompleteTask}
                disabled={!completionPhoto || completeMutation.isPending}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                size="lg"
              >
                {completeMutation.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Mark as Complete
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}