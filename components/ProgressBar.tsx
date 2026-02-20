import React from 'react';

interface ProgressBarProps {
  progress: number;
}

const ProgressBar = ({ progress }: ProgressBarProps) => {
  return (
    <div className="w-full bg-slate-200 rounded-full h-3.5 shadow-inner overflow-hidden">
      <div
        className="bg-mars-blue h-3.5 rounded-full transition-all duration-500 ease-out"
        style={{ width: `${progress}%` }}
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
      </div>
    </div>
  );
};

export default ProgressBar;