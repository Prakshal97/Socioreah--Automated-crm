/**
 * Pipeline / Kanban View Page
 * Drag-and-drop lead pipeline with all 10 stages
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { motion } from 'framer-motion';
import { Star, Mail, Phone, MoreHorizontal, Loader2, Users, Search } from 'lucide-react';
import { leadsApi } from '../services/api';
import { Lead, PipelineStage } from '../types';
import { useNavigate } from 'react-router-dom';

const STAGES: { key: PipelineStage; label: string; color: string; bgColor: string }[] = [
  { key: 'NEW', label: 'New', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  { key: 'CONTACTED', label: 'Contacted', color: 'text-blue-600', bgColor: 'bg-blue-50' },
  { key: 'EMAIL_SENT', label: 'Email Sent', color: 'text-purple-600', bgColor: 'bg-purple-50' },
  { key: 'OPENED', label: 'Opened', color: 'text-yellow-600', bgColor: 'bg-yellow-50' },
  { key: 'REPLIED', label: 'Replied', color: 'text-indigo-600', bgColor: 'bg-indigo-50' },
  { key: 'INTERESTED', label: 'Interested', color: 'text-pink-600', bgColor: 'bg-pink-50' },
  { key: 'MEETING_SCHEDULED', label: 'Meeting', color: 'text-teal-600', bgColor: 'bg-teal-50' },
  { key: 'PROPOSAL_SENT', label: 'Proposal', color: 'text-orange-600', bgColor: 'bg-orange-50' },
  { key: 'WON', label: 'Won', color: 'text-green-600', bgColor: 'bg-green-50' },
  { key: 'LOST', label: 'Lost', color: 'text-red-600', bgColor: 'bg-red-50' },
];

function LeadCard({ lead, index }: { lead: Lead; index: number }) {
  const navigate = useNavigate();

  return (
    <Draggable draggableId={lead.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => navigate(`/leads/${lead.id}`)}
          className={`
            bg-white rounded-xl border border-gray-100 p-3.5 cursor-pointer
            hover:shadow-card transition-all duration-200 group
            ${snapshot.isDragging ? 'shadow-elevated rotate-1 scale-105' : ''}
          `}
        >
          {/* Doctor Name */}
          <p className="text-sm font-semibold text-gray-900 group-hover:text-primary-800 transition-colors truncate">
            {lead.doctorName}
          </p>
          {lead.clinicName && (
            <p className="text-xs text-gray-400 mt-0.5 truncate">{lead.clinicName}</p>
          )}

          {/* Tags */}
          <div className="flex flex-wrap gap-1 mt-2">
            {lead.specialization && (
              <span className="px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded text-[10px]">
                {lead.specialization}
              </span>
            )}
            {lead.city && (
              <span className="px-1.5 py-0.5 bg-blue-50 text-blue-500 rounded text-[10px]">
                {lead.city}
              </span>
            )}
          </div>

          {/* Meta */}
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-2">
              {lead.googleRating && (
                <span className="flex items-center gap-0.5 text-[10px] text-gray-500">
                  <Star size={10} className="text-yellow-400 fill-current" />
                  {lead.googleRating}
                </span>
              )}
              <span className={`
                px-1.5 py-0.5 rounded text-[10px] font-medium
                ${lead.priority === 'URGENT' ? 'bg-red-100 text-red-600' :
                  lead.priority === 'HIGH' ? 'bg-yellow-100 text-yellow-600' :
                  lead.priority === 'MEDIUM' ? 'bg-blue-100 text-blue-600' :
                  'bg-gray-100 text-gray-500'}
              `}>
                {lead.priority}
              </span>
            </div>
            {lead.assignedTo && (
              <div className="w-5 h-5 rounded-full bg-primary-200 flex items-center justify-center text-[9px] font-bold text-primary-800">
                {lead.assignedTo.name.charAt(0)}
              </div>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
}

export default function Pipeline() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['pipeline', search],
    queryFn: () => leadsApi.getPipeline({ search: search || undefined }),
  });

  const updateStageMutation = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: PipelineStage }) =>
      leadsApi.updatePipelineStage(id, stage),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pipeline'] });
    },
  });

  const pipelineData: Record<string, Lead[]> = data?.data?.data || {};

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const { draggableId, destination } = result;
    const newStage = destination.droppableId as PipelineStage;
    updateStageMutation.mutate({ id: draggableId, stage: newStage });
  };

  const totalLeads = Object.values(pipelineData).reduce((sum, arr) => sum + arr.length, 0);

  return (
    <div className="space-y-5 h-full">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Pipeline</h1>
          <p className="page-subtitle">{totalLeads} active leads across {STAGES.length} stages</p>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search leads..."
            className="input pl-9 py-2 w-52"
          />
        </div>
      </div>

      {/* Kanban Board */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 size={24} className="animate-spin text-gray-300" />
        </div>
      ) : (
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: 'calc(100vh - 200px)' }}>
            {STAGES.map(({ key, label, color, bgColor }) => {
              const stageLeads = pipelineData[key] || [];
              return (
                <motion.div
                  key={key}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex-shrink-0 w-60 flex flex-col"
                >
                  {/* Stage Header */}
                  <div className={`flex items-center justify-between px-3 py-2 rounded-t-xl ${bgColor} border border-b-0 border-gray-100`}>
                    <span className={`text-xs font-semibold ${color}`}>{label}</span>
                    <span className={`text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center ${bgColor} ${color} border border-current/20`}>
                      {stageLeads.length}
                    </span>
                  </div>

                  {/* Droppable Column */}
                  <Droppable droppableId={key}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`
                          flex-1 p-2 space-y-2 rounded-b-xl border border-gray-100 min-h-[400px]
                          transition-all duration-200
                          ${snapshot.isDraggingOver ? 'bg-primary-50/50 border-primary-200' : 'bg-gray-50/50'}
                        `}
                      >
                        {stageLeads.map((lead, index) => (
                          <LeadCard key={lead.id} lead={lead} index={index} />
                        ))}
                        {provided.placeholder}
                        {stageLeads.length === 0 && !snapshot.isDraggingOver && (
                          <div className="flex items-center justify-center h-20 text-center">
                            <p className="text-xs text-gray-300">Drop leads here</p>
                          </div>
                        )}
                      </div>
                    )}
                  </Droppable>
                </motion.div>
              );
            })}
          </div>
        </DragDropContext>
      )}
    </div>
  );
}
