import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Globe, Share2, Star, CheckCircle, XCircle, AlertCircle, TrendingUp, Search, BrainCircuit, Mail, MapPin, Sparkles } from 'lucide-react';
import { leadFinderApi } from '../../services/api';

export default function LeadFinderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: lead, isLoading, error } = useQuery({
    queryKey: ['leadProfile', id],
    queryFn: () => leadFinderApi.getById(id!).then(res => res.data),
    enabled: !!id,
    refetchInterval: (data) => data && data.status !== 'ANALYZED' ? 3000 : false
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[60vh]">
        <Loader2 className="animate-spin text-primary-500 mb-4" size={40} />
        <p className="text-gray-500">Loading AI Analysis...</p>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="p-6 text-center text-red-500">
        Failed to load lead profile.
      </div>
    );
  }

  const websiteAudit = lead.websiteAudits?.[0];
  const socialAudit = lead.socialAudit;
  const googleAudit = lead.googleAudit;
  const analysis = lead.analysis;

  const isAnalyzing = lead.status !== 'ANALYZED';

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Navigation */}
      <button 
        onClick={() => navigate('/lead-finder')}
        className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft size={16} /> Back to Lead Discovery
      </button>

      {/* Main Profile Header */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{lead.clinicName || lead.doctorName}</h1>
          <p className="text-gray-500 mt-1">{lead.specialization} • {lead.city}, {lead.state}</p>
          <div className="flex flex-wrap gap-3 mt-4">
            {lead.email ? (
              <a href={`mailto:${lead.email}`} className="text-sm flex items-center gap-1 text-primary-600 hover:underline"><Mail size={14} /> {lead.email}</a>
            ) : (
              <span className="text-sm flex items-center gap-1 text-gray-500 italic"><Mail size={14} /> No email found — use phone/WhatsApp</span>
            )}
            {lead.phone && <span className="text-sm text-gray-600">📞 {lead.phone}</span>}
            {lead.website && <a href={lead.website} target="_blank" rel="noreferrer" className="text-sm flex items-center gap-1 text-primary-600 hover:underline"><Globe size={14} /> Website</a>}
            {lead.mapsUrl && <a href={lead.mapsUrl} target="_blank" rel="noreferrer" className="text-sm flex items-center gap-1 text-primary-600 hover:underline"><MapPin size={14} /> Maps</a>}
          </div>
        </div>

        <div className="flex items-center gap-6 bg-gray-50 p-4 rounded-lg border border-gray-100">
          {isAnalyzing ? (
            <div className="flex items-center gap-3 text-blue-600 font-medium">
              <Loader2 className="animate-spin" size={24} /> AI is analyzing...
            </div>
          ) : (
            <>
              <div className="text-center">
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Lead Score</p>
                <div className={`text-3xl font-bold ${lead.leadScore >= 70 ? 'text-green-600' : lead.leadScore >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                  {lead.leadScore}
                </div>
              </div>
              <div className="w-px h-12 bg-gray-200"></div>
              <div className="text-center">
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Digital Maturity</p>
                <div className="text-3xl font-bold text-blue-600">{lead.digitalMaturity}%</div>
              </div>
            </>
          )}
        </div>
      </div>

      {!isAnalyzing && analysis && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* AI Insights Panel (Takes up 2 columns) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-gradient-to-br from-indigo-50 to-white p-6 rounded-xl border border-indigo-100 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <BrainCircuit size={100} />
              </div>
              
              <h2 className="text-lg font-semibold text-indigo-900 flex items-center gap-2 mb-4">
                <Sparkles className="text-indigo-600" size={20} /> AI Strategic Analysis
              </h2>
              
              <div className="space-y-4 relative z-10">
                <div>
                  <h3 className="text-sm font-bold text-gray-700">Core Insights</h3>
                  <p className="text-gray-700 mt-1">{analysis.insights}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div className="bg-white p-4 rounded-lg border border-indigo-50 shadow-sm">
                    <h3 className="text-xs uppercase font-bold text-gray-500 mb-2">Recommended Hook</h3>
                    <p className="text-sm font-medium text-gray-900 italic">"{analysis.bestHook}"</p>
                  </div>
                  <div className="bg-white p-4 rounded-lg border border-indigo-50 shadow-sm">
                    <h3 className="text-xs uppercase font-bold text-gray-500 mb-2">Recommended CTA</h3>
                    <p className="text-sm font-medium text-gray-900 italic">"{analysis.bestCta}"</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  <span className="text-xs font-semibold px-2 py-1 bg-white border border-gray-200 rounded-md">
                    Closing Probability: <span className="text-green-600">{analysis.closingProbability}%</span>
                  </span>
                  <span className="text-xs font-semibold px-2 py-1 bg-white border border-gray-200 rounded-md">
                    Est. LTV: <span className="text-indigo-600">₹{analysis.potentialLtv?.toLocaleString()}</span>
                  </span>
                  <span className="text-xs font-semibold px-2 py-1 bg-white border border-gray-200 rounded-md">
                    Pitch Difficulty: <span className="text-orange-600">{analysis.emailDifficulty}</span>
                  </span>
                </div>
                
                {analysis.suggestedServices && (
                  <div className="mt-4 pt-4 border-t border-indigo-100">
                    <h3 className="text-sm font-bold text-gray-700 mb-2">Suggested Services to Pitch</h3>
                    <div className="flex gap-2">
                      {Array.isArray(analysis.suggestedServices) && analysis.suggestedServices.map((service: string, i: number) => (
                        <span key={i} className="px-3 py-1 bg-indigo-100 text-indigo-800 text-xs rounded-full font-medium">{service}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Audit Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Website Audit */}
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-4">
                  <Globe className="text-blue-500" size={18} /> Website Audit
                </h3>
                {websiteAudit ? (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                      <span className="text-gray-500">Performance Score</span>
                      <span className={`font-bold ${websiteAudit.pageSpeed && websiteAudit.pageSpeed > 70 ? 'text-green-600' : 'text-orange-500'}`}>{websiteAudit.pageSpeed}/100</span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                      <span className="text-gray-500">Mobile Responsive</span>
                      {websiteAudit.responsive ? <CheckCircle size={16} className="text-green-500" /> : <XCircle size={16} className="text-red-500" />}
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                      <span className="text-gray-500">SSL Secure</span>
                      {websiteAudit.ssl ? <CheckCircle size={16} className="text-green-500" /> : <AlertCircle size={16} className="text-orange-500" />}
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                      <span className="text-gray-500">SEO Quality</span>
                      <span className="font-medium text-gray-700">{websiteAudit.seoQuality}</span>
                    </div>
                  </div>
                ) : (
                  <div className="h-32 flex flex-col items-center justify-center text-center">
                    <AlertCircle className="text-gray-300 mb-2" size={24} />
                    <p className="text-sm text-gray-500">No website found.<br/>Great opportunity to pitch web development!</p>
                  </div>
                )}
              </div>

              {/* Social & Google Audit */}
              <div className="space-y-6">
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-4">
                    <Search className="text-red-500" size={18} /> Google Business
                  </h3>
                  {googleAudit ? (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                        <span className="text-gray-500">Rating</span>
                        <span className="font-bold flex items-center gap-1 text-gray-900"><Star size={14} className="text-yellow-400 fill-yellow-400" /> {googleAudit.rating}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                        <span className="text-gray-500">Total Reviews</span>
                        <span className="font-medium text-gray-900">{googleAudit.reviewsCount}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 text-center py-4">No Google Business Profile found.</p>
                  )}
                </div>

                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-4">
                    <Share2 className="text-pink-500" size={18} /> Social Media
                  </h3>
                  {socialAudit ? (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                        <span className="text-gray-500">Instagram Followers</span>
                        <span className="font-medium text-gray-900">{socialAudit.instagramFollowers || 'None'}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                        <span className="text-gray-500">Facebook Followers</span>
                        <span className="font-medium text-gray-900">{socialAudit.facebookFollowers || 'None'}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 text-center py-4">No social media profiles found.</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Sidebar (Action Panel) */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm sticky top-6">
              <h3 className="font-bold text-gray-900 mb-4">Actions</h3>
              
              {lead.emailReady ? (
                <div className="space-y-4">
                  <div className="p-3 bg-green-50 border border-green-100 rounded-lg flex items-start gap-3">
                    <CheckCircle className="text-green-500 shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-sm font-medium text-green-900">Ready for Outreach</p>
                      <p className="text-xs text-green-700 mt-1">{lead.emailReadyReason}</p>
                    </div>
                  </div>
                  <button className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors flex justify-center items-center gap-2">
                    <Mail size={16} /> Generate Pitch Email
                  </button>
                  <button className="w-full py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg font-medium transition-colors">
                    Add to CRM Pipeline
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3">
                    <XCircle className="text-red-500 shrink-0 mt-0.5" size={18} />
                    <div>
                      <p className="text-sm font-medium text-red-900">Not Ready</p>
                      <p className="text-xs text-red-700 mt-1">{lead.emailReadyReason}</p>
                    </div>
                  </div>
                  <button className="w-full py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg font-medium transition-colors" disabled>
                    Needs Manual Review
                  </button>
                </div>
              )}
            </div>
            
            {/* Score History */}
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-4">
                <TrendingUp className="text-gray-400" size={18} /> Score Log
              </h3>
              <div className="space-y-4">
                {lead.scoreHistory?.map((history: any) => (
                  <div key={history.id} className="relative pl-4 border-l-2 border-primary-100">
                    <div className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-primary-500"></div>
                    <p className="text-sm font-medium text-gray-900">Score updated to {history.leadScore}</p>
                    <p className="text-xs text-gray-500 mt-1">{new Date(history.createdAt).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
