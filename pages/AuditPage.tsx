import React, { useState, useRef, useEffect } from 'react';
import { analyzeShelf, fileToBase64, reverseGeocode, analyzeShelfAttention, saveAuditToSheet, getRecommendations } from '../services/geminiService';
import ProgressBar from '../components/ProgressBar';
import Spinner from '../components/Spinner';
import AttentionHeatmap from '../components/AttentionHeatmap';
import type { Audit, ShelfItem, HeatmapZone } from '../types';

interface AuditPageProps {
  setPage: (page: 'audit' | 'analysis') => void;
  addAudit: (audit: Audit) => void;
}

// Icon components for better aesthetics
const CameraIcon = ({className}: {className: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);
const UploadIcon = ({className}: {className: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
);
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


/**
 * Generates a cryptographically secure 12-digit alphanumeric ID.
 * Falls back to Math.random if crypto is not available.
 */
const generateAlphanumericId = (length: number): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const crypto = window.crypto || (window as any).msCrypto; // for better randomness
  if (crypto && crypto.getRandomValues) {
    const values = new Uint32Array(length);
    crypto.getRandomValues(values);
    for (let i = 0; i < length; i++) {
      result += chars[values[i] % chars.length];
    }
  } else {
    // Fallback for older browsers
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  }
  return result;
};

const AuditPage = ({ setPage, addAudit }: AuditPageProps) => {
  const [image, setImage] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<ShelfItem[] | null>(null);
  const [recommendations, setRecommendations] = useState<string[] | null>(null);
  const [heatmap, setHeatmap] = useState<HeatmapZone[] | null>(null);
  const [isHeatmapLoading, setIsHeatmapLoading] = useState<boolean>(false);
  const [heatmapError, setHeatmapError] = useState<string | null>(null);
  const [showResults, setShowResults] = useState<boolean>(false);
  
  // Live location state, continuously updated on page load
  const [liveLocation, setLiveLocation] = useState<Audit['location'] | null>(null);
  const [locationStatus, setLocationStatus] = useState<string>('Requesting location...');
  
  // Location state locked in for a specific audit
  const [auditLocation, setAuditLocation] = useState<Audit['location'] | null>(null);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  
  const takePhotoInputRef = useRef<HTMLInputElement>(null);
  const uploadPhotoInputRef = useRef<HTMLInputElement>(null);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocation is not supported by your browser.');
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    const WATCH_DURATION = 10000; // Refine for a max of 10 seconds.
    const TARGET_ACCURACY = 20; // meters

    let bestPosition: GeolocationPosition | null = null;
    setLocationStatus('Acquiring high-accuracy location...');

    const getFallbackLocation = () => {
        setLocationStatus('High accuracy failed. Trying standard location...');
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude, accuracy } = position.coords;
                reverseGeocode(latitude, longitude)
                    .then(name => {
                        const newLocation: Audit['location'] = { latitude, longitude, name, accuracy };
                        setLiveLocation(newLocation);
                        setLocationStatus(`Location found: ${name} (Accuracy: ${accuracy.toFixed(0)}m)`);
                    })
                    .catch(() => {
                        const newLocation: Audit['location'] = { latitude, longitude, name: 'Name unavailable', accuracy };
                        setLiveLocation(newLocation);
                        setLocationStatus(`Location found (Accuracy: ${accuracy.toFixed(0)}m)`);
                    });
            },
            () => {
                setLocationStatus('Location unavailable. Please check permissions.');
            },
            { enableHighAccuracy: false, timeout: 5000 } // Give it a 5s timeout
        );
    };

    const stopWatching = (timedOut: boolean = false) => {
        if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
            if (bestPosition) {
                 setLocationStatus(prevStatus => prevStatus.replace('Acquiring...', 'Locked').replace('Improving...', 'Locked'));
            } else if (timedOut) {
                 getFallbackLocation();
            }
        }
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setLocationStatus(`Improving location accuracy... Current: ${accuracy.toFixed(0)}m`);
        
        if (!bestPosition || accuracy < bestPosition.coords.accuracy) {
          bestPosition = position;
          reverseGeocode(latitude, longitude)
            .then(name => {
              const newLocation: Audit['location'] = { latitude, longitude, name, accuracy };
              setLiveLocation(newLocation);
              if(watchIdRef.current !== null) {
                setLocationStatus(`Acquiring... ${name} (Accuracy: ${accuracy.toFixed(0)}m)`);
              }
            })
            .catch(() => {
               const newLocation: Audit['location'] = { latitude, longitude, name: 'Name unavailable', accuracy };
               setLiveLocation(newLocation);
            });
        }
        
        if (accuracy <= TARGET_ACCURACY) {
          stopWatching(false);
        }
      },
      () => {
        setLocationStatus('Could not get high-accuracy location.');
        stopWatching(false); // Stop the watch if it's still running
        getFallbackLocation();
      },
      { enableHighAccuracy: true, maximumAge: 0 }
    );

    const timeoutId = setTimeout(() => stopWatching(true), WATCH_DURATION);

    return () => { // Cleanup on component unmount
      clearTimeout(timeoutId);
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);


  const resetState = () => {
    setImage(null);
    setFile(null);
    setAnalysis(null);
    setRecommendations(null);
    setShowResults(false);
    setAuditLocation(null);
    setError(null);
    setProgress(0);
    setProgressMessage('');
    setHeatmap(null);
    setIsHeatmapLoading(false);
    setHeatmapError(null);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      resetState();
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => setImage(reader.result as string);
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setAnalysis(null);
    setRecommendations(null);
    setShowResults(false);
    setProgress(0);
    setProgressMessage('Initializing analysis...');

    try {
      // Lock in the location from the live state at the start of analysis.
      setAuditLocation(liveLocation);

      setProgress(10);
      setProgressMessage('Preparing image for analysis...');
      const base64Image = await fileToBase64(file);

      setProgress(25);
      setProgressMessage('AI is calculating shelf share...');
      const analysisResult = await analyzeShelf(base64Image, file.type);
      
      setProgress(75);
      setProgressMessage('Generating actionable AI recommendations...');
      const recommendationsResult = await getRecommendations(base64Image, file.type, analysisResult);
      setRecommendations(recommendationsResult);

      setProgress(100);
      setProgressMessage('Analysis Complete!');
      const sortedResult = analysisResult.sort((a, b) => b.share - a.share);
      setAnalysis(sortedResult);
    } catch (err: any) {
      setError(err.message || "An unknown error occurred during analysis.");
      setProgress(0);
    } finally {
        setLoading(false);
    }
  };

  const handleGenerateHeatmap = async () => {
    if (!file || !image) return;
    setIsHeatmapLoading(true);
    setHeatmapError(null);
    setHeatmap(null);
    try {
        const base64Image = image.split(',')[1];
        const heatmapResult = await analyzeShelfAttention(base64Image, file.type);
        setHeatmap(heatmapResult);
    } catch (err: any) {
        setHeatmapError(err.message || "An unknown error occurred during heatmap generation.");
    } finally {
        setIsHeatmapLoading(false);
    }
  };

  const handleSaveAudit = async () => {
    if (image && analysis) {
      setIsSaving(true);
      const newAudit: Audit = {
        id: generateAlphanumericId(12),
        timestamp: Date.now(),
        image,
        analysis,
        location: auditLocation || undefined,
        heatmap: heatmap || undefined,
        recommendations: recommendations || undefined,
      };
      
      // Save locally first for resilience
      addAudit(newAudit);

      try {
        await saveAuditToSheet(newAudit);
        alert("Audit saved to History and Google Sheet tracker!");
      } catch (error: any) {
        console.error("Failed to save to Google Sheet:", error);
        alert(`Audit saved locally, but failed to save to Google Sheet: ${error.message}`);
      } finally {
        setIsSaving(false);
        resetState();
      }
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
       <div className="bg-white p-4 rounded-xl shadow-sm flex items-start space-x-4">
          <LocationMarkerIcon className="h-8 w-8 text-slate-400 mt-1 flex-shrink-0" />
          <div>
            <h3 className="font-bold text-slate-800">Current Location</h3>
            {liveLocation ? (
              <>
                <p className="text-sm font-medium text-slate-600">{liveLocation.name}</p>
                <p className="text-xs text-slate-500 font-mono">
                  Lat: {liveLocation.latitude.toFixed(5)}, Lon: {liveLocation.longitude.toFixed(5)}
                  {liveLocation.accuracy && ` (Accuracy: ${liveLocation.accuracy.toFixed(0)}m)`}
                </p>
              </>
            ) : (
               <p className="text-sm text-slate-500 italic">{locationStatus}</p>
            )}
          </div>
        </div>

       <div className="bg-white p-6 rounded-xl shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800 mb-3">Welcome to ShelfSight</h2>
        <p className="text-slate-600 mb-4">Follow these simple steps to analyze your retail shelves:</p>
        <ol className="list-decimal list-inside space-y-2 text-slate-600">
          <li>Use your camera or upload a photo of the shelf.</li>
          <li>Click <strong>Analyze Shelf</strong> to start the AI analysis and capture your location.</li>
          <li>Once complete, click <strong>See Output</strong> to view the results.</li>
          <li><strong>Save the Audit</strong> to your history for later review.</li>
        </ol>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm">
        <h2 className="text-2xl font-bold text-slate-800 mb-4">1. Select Your Image</h2>
        <input type="file" accept="image/*" capture="environment" ref={takePhotoInputRef} onChange={handleFileChange} className="hidden" />
        <input type="file" accept="image/*" ref={uploadPhotoInputRef} onChange={handleFileChange} className="hidden" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button onClick={() => takePhotoInputRef.current?.click()} className="flex items-center justify-center bg-mars-orange text-white font-bold py-3 px-4 rounded-lg hover:bg-opacity-90 transition transform hover:scale-105 duration-300 ease-in-out text-lg shadow-md">
                <CameraIcon className="h-6 w-6 mr-3" />Take Photo
            </button>
            <button onClick={() => uploadPhotoInputRef.current?.click()} className="flex items-center justify-center bg-mars-tan text-white font-bold py-3 px-4 rounded-lg hover:bg-opacity-90 transition transform hover:scale-105 duration-300 ease-in-out text-lg shadow-md">
                <UploadIcon className="h-6 w-6 mr-3" />Upload Photo
            </button>
        </div>

        {image && !loading && (
          <div className="mt-6 border border-slate-200 rounded-xl p-4 bg-slate-50">
            <h3 className="text-lg font-semibold text-slate-700 mb-3">Image Preview</h3>
            <img src={image} alt="Shelf preview" className="rounded-lg max-h-72 w-full object-contain" />
            <button onClick={handleAnalyze} className="mt-4 w-full bg-mars-blue text-white font-bold py-3 px-4 rounded-lg hover:bg-opacity-90 disabled:bg-slate-400 transition shadow-md">
              2. Analyze Shelf
            </button>
          </div>
        )}
      </div>

      {(loading || (analysis && !showResults) || error) && (
        <div className="bg-white p-6 rounded-xl shadow-sm">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">3. Analysis Status</h2>
            {loading && (
                <div className="space-y-4 text-center">
                    <Spinner />
                    <p className="text-slate-600 font-medium h-6">{progressMessage}</p>
                    <ProgressBar progress={progress} />
                </div>
            )}
            {error && !loading && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg" role="alert">{error}</div>}
            {analysis && !loading && !showResults && (
                <div className="text-center">
                    <h3 className="text-xl font-bold text-mars-blue mb-2">Analysis Complete!</h3>
                    <p className="text-slate-600 mb-4">Your shelf analysis is ready to be viewed.</p>
                    <button onClick={() => setShowResults(true)} className="bg-mars-orange text-white font-bold py-3 px-6 rounded-lg hover:bg-opacity-90 transition shadow-md">
                        See Output
                    </button>
                </div>
            )}
        </div>
      )}
      
      {showResults && analysis && (
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-2xl font-bold text-slate-800 mb-4">4. Analysis Results</h2>
            {auditLocation && (
              <div className="bg-slate-100 p-3 rounded-lg mb-4 text-sm text-slate-700 border border-slate-200">
                  <div className="flex items-start space-x-3">
                    <LocationMarkerIcon className="h-5 w-5 mt-0.5 text-slate-500 flex-shrink-0" />
                    <div>
                        <p className="font-bold">{auditLocation.name}</p>
                        <p className="text-xs font-mono text-slate-500">
                            Lat: {auditLocation.latitude.toFixed(5)}, Lon: {auditLocation.longitude.toFixed(5)}
                            {auditLocation.accuracy && ` (Accuracy: ${auditLocation.accuracy.toFixed(0)}m)`}
                        </p>
                    </div>
                  </div>
              </div>
            )}

          {recommendations && (
            <div className="mb-6">
              <h3 className="font-semibold text-lg text-slate-700 mb-3 flex items-center">
                <SparklesIcon className="h-6 w-6 mr-2 text-mars-orange" />
                AI Recommendations
              </h3>
              {recommendations.length > 0 ? (
                <ul className="space-y-3">
                  {recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-lg">
                      <LightBulbIcon className="h-6 w-6 mr-3 text-amber-500 flex-shrink-0 mt-0.5" />
                      <span className="text-amber-900">{rec}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg text-sm">
                  <p>No immediate actions required based on the analysis. The shelf appears to be in good condition according to the defined rules.</p>
                </div>
              )}
            </div>
           )}

           <div className="bg-blue-50 border border-blue-200 text-blue-800 p-4 rounded-lg mb-6 text-sm" role="alert">
            <p className="font-bold mb-1">How to read the results:</p>
            <ul className="list-disc list-inside space-y-1">
              <li><strong>Count:</strong> The number of individual products identified for each brand.</li>
              <li><strong>Price:</strong> The price per item, if a price tag was visible to the AI.</li>
              <li><strong>Share of Shelf (%):</strong> The estimated visible <strong>area</strong> a brand occupies, measuring its visual impact.</li>
            </ul>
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
                      {analysis.map((item) => (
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
          
          <div className="mt-8 pt-6 border-t border-slate-200">
            <h3 className="font-semibold text-lg text-slate-700 mb-3">Attention Heatmap Analysis</h3>
            <p className="text-sm text-slate-600 mb-4">Generate a heatmap to identify which parts of the shelf attract the most visual attention. Zones are scored 1 (low) to 10 (high).</p>
            { !heatmap && !isHeatmapLoading && !heatmapError && (
              <button onClick={handleGenerateHeatmap} disabled={isHeatmapLoading} className="bg-mars-tan text-white font-bold py-2 px-5 rounded-lg hover:bg-opacity-90 transition shadow-md disabled:bg-slate-400">
                {isHeatmapLoading ? 'Generating...' : 'Generate Attention Heatmap'}
              </button>
            )}
            { isHeatmapLoading && <div className="text-center"><Spinner /></div> }
            { heatmapError && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg" role="alert">{heatmapError}</div> }
            { heatmap && <div className="mt-4"><AttentionHeatmap imageSrc={image as string} heatmapData={heatmap} /></div> }
          </div>

          <button 
            onClick={handleSaveAudit} 
            disabled={isSaving}
            className="mt-8 w-full bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 transition shadow-md disabled:bg-slate-400 disabled:cursor-not-allowed">
            {isSaving ? 'Saving...' : 'Save Audit to History'}
          </button>
        </div>
      )}

      <div className="text-center pt-4">
        <button onClick={() => setPage('analysis')} className="bg-slate-700 text-white font-bold py-2 px-6 rounded-lg hover:bg-slate-800 transition">
          View Past Audits
        </button>
      </div>
    </div>
  );
};

export default AuditPage;