
import React, { useState } from 'react';
import type { Audit } from '../types';
import AttentionHeatmap from '../components/AttentionHeatmap';

interface AnalysisPageProps {
  setPage: (page: 'audit' | 'analysis') => void;
  audits: Audit[];
}

const LocationMarkerIcon = ({className}: {className: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

const SparklesIcon = ({className}: {className: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
    </svg>
);
const LightBulbIcon = ({className}: {className: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    </svg>
);

const AnalysisPage = ({ setPage, audits }: AnalysisPageProps) => {
  const [selectedAudit, setSelectedAudit] = useState<Audit | null>(null);

  if (selectedAudit) {
    return (
      <div className="p-4 sm:p-6 space-y-6">
        <div className="bg-white p-6 rounded-xl shadow-sm">
            <button onClick={() => setSelectedAudit(null)} className="mb-6 bg-slate-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-slate-800 transition">&larr; Back to Audit History</button>
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Audit Details</h2>
            <div className="mb-4 space-y-2 text-slate-600">
              <p><strong>Date:</strong> {new Date(selectedAudit.timestamp).toLocaleString()}</p>
              {selectedAudit.location && (
                <div>
                  <div className="flex items-start space-x-2">
                      <LocationMarkerIcon className="h-5 w-5 mt-0.5 text-slate-400 flex-shrink-0" />
                      <div>
                        <p><strong>Location:</strong> {selectedAudit.location.name}</p>
                        <p className="text-xs font-mono text-slate-500">
                          Lat: {selectedAudit.location.latitude.toFixed(5)}, Lon: {selectedAudit.location.longitude.toFixed(5)}
                          {selectedAudit.location.accuracy && ` (Accuracy: ${selectedAudit.location.accuracy.toFixed(0)}m)`}
                        </p>
                      </div>
                  </div>
                </div>
              )}
            </div>
            
            {selectedAudit.recommendations && (
                <div className="my-6">
                    <h3 className="font-semibold text-lg text-slate-700 mb-3 flex items-center">
                        <SparklesIcon className="h-6 w-6 mr-2 text-mars-orange" />
                        AI Recommendations
                    </h3>
                    {selectedAudit.recommendations.length > 0 ? (
                    <ul className="space-y-3">
                        {selectedAudit.recommendations.map((rec, index) => (
                        <li key={index} className="flex items-start bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-lg">
                            <LightBulbIcon className="h-6 w-6 mr-3 text-amber-500 flex-shrink-0 mt-0.5" />
                            <span className="text-amber-900">{rec}</span>
                        </li>
                        ))}
                    </ul>
                    ) : (
                    <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg text-sm">
                        <p>No actions were required for this audit. The shelf was in good condition.</p>
                    </div>
                    )}
                </div>
            )}

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
              <img src={selectedAudit.image} alt="Audited shelf" className="rounded-lg max-h-96 w-full object-contain" />
            </div>
            
            <div className="flex flex-col">
              <h3 className="font-semibold text-lg text-slate-700 mb-3">Data Breakdown</h3>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-full bg-white text-sm">
                  <thead className="bg-slate-100">
                      <tr>
                          <th className="py-3 px-4 text-left font-semibold text-slate-600">Brand</th>
                          <th className="py-3 px-4 text-right font-semibold text-slate-600">Count</th>
                          <th className="py-3 px-4 text-right font-semibold text-slate-600">Price</th>
                          <th className="py-3 px-4 text-right font-semibold text-slate-600">Share of Shelf</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                      {selectedAudit.analysis.sort((a,b) => b.share - a.share).map((item) => (
                          <tr key={item.brand} className="hover:bg-slate-50">
                              <td className="py-3 px-4 font-medium text-slate-800">{item.brand}</td>
                              <td className="py-3 px-4 text-right font-mono text-slate-700">{item.count}</td>
                              <td className="py-3 px-4 text-right font-mono text-slate-700">{item.price ? `$${item.price.toFixed(2)}` : 'N/A'}</td>
                              <td className="py-3 px-4 text-right font-mono text-slate-700">{item.share.toFixed(1)}%</td>
                          </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedAudit.heatmap && selectedAudit.heatmap.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-200">
                <h3 className="font-semibold text-lg text-slate-700 mb-3">Attention Heatmap</h3>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <AttentionHeatmap imageSrc={selectedAudit.image} heatmapData={selectedAudit.heatmap} />
                </div>
              </div>
            )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
            <h2 className="text-2xl font-bold text-slate-800">Audit History</h2>
            <button
                onClick={() => setPage('audit')}
                className="bg-mars-orange text-white font-bold py-2 px-5 rounded-lg hover:bg-opacity-90 transition shadow-md w-full sm:w-auto"
            >
                + New Audit
            </button>
        </div>
        {audits.length === 0 ? (
          <div className="text-center py-12">
             <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
             </svg>
             <h3 className="mt-2 text-sm font-medium text-slate-600">No Saved Audits</h3>
             <p className="mt-1 text-sm text-slate-500">Get started by creating a new audit.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {audits.sort((a, b) => b.timestamp - a.timestamp).map(audit => (
              <div key={audit.id} onClick={() => setSelectedAudit(audit)} className="flex items-center p-4 bg-white rounded-lg border border-slate-200 hover:border-mars-blue hover:shadow-lg cursor-pointer transition-all duration-300">
                <img src={audit.image} alt="Shelf thumbnail" className="w-20 h-20 object-cover rounded-md mr-5 bg-slate-100" />
                <div className="flex-grow">
                  <p className="font-semibold text-slate-800">{new Date(audit.timestamp).toLocaleString()}</p>
                  {audit.location ? (
                     <p className="text-sm text-slate-500 flex items-center mt-1">
                        <LocationMarkerIcon className="h-4 w-4 mr-1.5 text-slate-400"/>
                        {audit.location.name}
                     </p>
                  ) : (
                     <p className="text-sm text-slate-400 italic mt-1">No location data</p>
                  )}
                </div>
                <div className="text-slate-400 group-hover:text-mars-blue">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalysisPage;