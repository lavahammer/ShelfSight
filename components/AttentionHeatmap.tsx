
import React from 'react';
import type { HeatmapZone } from '../types';

interface AttentionHeatmapProps {
  imageSrc: string;
  heatmapData: HeatmapZone[];
}

// Function to get color based on score (1-10).
const getHeatmapColor = (score: number) => {
  // More vibrant heatmap: from a semi-transparent yellow to a solid red.
  if (score <= 1) return 'rgba(0,0,0,0)'; // Fully transparent for lowest score
  const opacity = 0.2 + (score - 1) / 9 * 0.5; // Opacity from 0.2 to 0.7
  // Hue from green/yellow (120) to red (0)
  const hue = 120 - (score * 12);
  return `hsla(${hue}, 100%, 50%, ${opacity})`;
};


const AttentionHeatmap = ({ imageSrc, heatmapData }: AttentionHeatmapProps) => {
  if (!heatmapData || heatmapData.length === 0) {
    return null;
  }

  // Create a 10x10 grid from the flat array for easy rendering
  const grid: (HeatmapZone | null)[][] = Array(10).fill(null).map(() => Array(10).fill(null));
  heatmapData.forEach(zone => {
    if (zone.row >= 0 && zone.row < 10 && zone.col >= 0 && zone.col < 10) {
      grid[zone.row][zone.col] = zone;
    }
  });


  return (
    <div className="relative w-full max-w-full mx-auto" aria-label="Shelf attention heatmap">
      <img src={imageSrc} alt="Shelf analysis" className="w-full h-auto rounded-lg" />
      <div className="absolute top-0 left-0 w-full h-full grid grid-cols-10 grid-rows-10 pointer-events-none">
        {grid.flat().map((zone, index) => {
          const score = zone?.score || 0;
          return (
            <div
              key={index}
              className="border border-white/10 flex items-center justify-center"
              style={{ backgroundColor: getHeatmapColor(score) }}
            >
             {score > 1 && ( // Only show score if it's meaningful
                <span
                    className="text-white font-bold text-sm"
                    style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}
                >
                    {score}
                </span>
             )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AttentionHeatmap;
