import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Search, Loader2, Target, MapPin, Building2, ExternalLink, ChevronRight, Filter } from 'lucide-react';
import { leadFinderApi } from '../../services/api';

export default function LeadFinder() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [searchParams, setSearchParams] = useState({ query: '', city: 'Mumbai', specialization: 'Dentist' });
  const [filterStatus, setFilterStatus] = useState<string>('');

  const { data: leadsData, isLoading: isLoadingLeads } = useQuery({
    queryKey: ['leadFinder', filterStatus],
    queryFn: () => leadFinderApi.getAll(filterStatus ? { status: filterStatus } : {}).then(res => res.data),
    refetchInterval: 5000 // Poll every 5s for background job updates
  });

  const discoverMutation = useMutation({
    mutationFn: (data: typeof searchParams) => leadFinderApi.discover({ ...data, limit: 5 }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leadFinder'] });
    }
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchParams.query && !searchParams.specialization) return;
    discoverMutation.mutate(searchParams);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ANALYZED': return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 border border-green-200">Analyzed</span>;
      case 'ANALYZING': return <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1"><Loader2 size={10} className="animate-spin" /> Analyzing</span>;
      case 'DISCOVERED': return <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800 border border-yellow-200">Pending</span>;
      default: return <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800 border border-gray-200">{status}</span>;
    }
  };

  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-gray-400';
    if (score >= 80) return 'text-green-600 font-bold';
    if (score >= 60) return 'text-yellow-600 font-bold';
    return 'text-red-600 font-bold';
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Target className="text-primary-600" /> AI Lead Discovery Engine
          </h1>
          <p className="text-gray-500 mt-1">Automatically discover, audit, and score potential clinic leads.</p>
        </div>
      </div>

      {/* Discovery Search */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Discover New Leads</h2>
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="E.g. Dermatologist in Delhi" 
              value={searchParams.query}
              onChange={(e) => setSearchParams({...searchParams, query: e.target.value})}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="w-full md:w-48 relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="City" 
              value={searchParams.city}
              onChange={(e) => setSearchParams({...searchParams, city: e.target.value})}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="w-full md:w-48 relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Specialization" 
              value={searchParams.specialization}
              onChange={(e) => setSearchParams({...searchParams, specialization: e.target.value})}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <button 
            type="submit" 
            disabled={discoverMutation.isPending}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-70 flex items-center justify-center min-w-[120px]"
          >
            {discoverMutation.isPending ? <Loader2 className="animate-spin" size={20} /> : 'Discover'}
          </button>
        </form>
      </div>

      {/* Discovered Leads List */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50/50">
          <h2 className="text-lg font-semibold text-gray-800">Discovered Leads Queue</h2>
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gray-400" />
            <select 
              value={filterStatus} 
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-sm border border-gray-200 rounded-md py-1 px-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">All Statuses</option>
              <option value="DISCOVERED">Discovered</option>
              <option value="ANALYZING">Analyzing</option>
              <option value="ANALYZED">Analyzed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 text-gray-700 text-xs uppercase font-medium">
              <tr>
                <th className="px-6 py-3">Clinic / Doctor</th>
                <th className="px-6 py-3">Location</th>
                <th className="px-6 py-3">Contact</th>
                <th className="px-6 py-3">Score</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoadingLeads ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    <Loader2 className="animate-spin mx-auto mb-2 text-primary-500" size={24} />
                    Loading leads...
                  </td>
                </tr>
              ) : leadsData?.leads?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No leads discovered yet. Use the search above to find some!
                  </td>
                </tr>
              ) : (
                leadsData?.leads?.map((lead: any) => (
                  <tr key={lead.id} className="hover:bg-gray-50 transition-colors group cursor-pointer" onClick={() => navigate(`/lead-finder/${lead.id}`)}>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{lead.clinicName || lead.doctorName}</div>
                      <div className="text-xs text-gray-500">{lead.specialization}</div>
                      {lead.website && (
                        <a href={lead.website} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="text-xs text-primary-600 hover:underline flex items-center gap-1 mt-1">
                          <ExternalLink size={10} /> Website
                        </a>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {lead.city}, {lead.state}
                    </td>
                    <td className="px-6 py-4">
                      <div className="truncate max-w-[150px]" title={lead.email}>
                        {lead.email ? lead.email : <span className="text-gray-400 italic text-xs">Use Phone/WA</span>}
                      </div>
                      <div className="text-xs">{lead.phone || '—'}</div>
                    </td>
                    <td className="px-6 py-4">
                      {lead.status === 'ANALYZED' ? (
                        <div className="flex flex-col">
                          <span className={`text-lg ${getScoreColor(lead.leadScore)}`}>{lead.leadScore}/100</span>
                          <span className="text-xs text-gray-500">Maturity: {lead.digitalMaturity}%</span>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic text-xs">Waiting...</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(lead.status)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-2 text-gray-400 hover:text-primary-600 rounded-full hover:bg-primary-50 transition-colors">
                        <ChevronRight size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
