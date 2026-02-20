import React, { useState, useCallback } from 'react';
import Header from './components/Header';
import AuditPage from './pages/AuditPage';
import AnalysisPage from './pages/AnalysisPage';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { Audit } from './types';

const App = () => {
  const [page, setPage] = useState<'audit' | 'analysis'>('audit');
  const [audits, setAudits] = useLocalStorage<Audit[]>('shelf-audits', []);

  const addAudit = useCallback((newAudit: Audit) => {
    setAudits(prevAudits => [newAudit, ...prevAudits]);
  }, [setAudits]);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto max-w-5xl w-full">
        {page === 'audit' ? (
          <AuditPage setPage={setPage} addAudit={addAudit} />
        ) : (
          <AnalysisPage setPage={setPage} audits={audits} />
        )}
      </main>
       <footer className="w-full text-center py-5 bg-slate-200 text-slate-500 text-sm mt-6">
        <p>© {new Date().getFullYear()} ShelfSight. All Rights Reserved. | Exclusively built for MW Asia. | v0.2</p>
      </footer>
    </div>
  );
};

export default App;