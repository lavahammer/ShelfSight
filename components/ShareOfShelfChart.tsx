import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { ShelfItem } from '../types';

interface ShareOfShelfChartProps {
  data: ShelfItem[];
}

const COLORS = ['#0000A0', '#ff6400', '#b98c52', '#FFBB28', '#FF8042', '#0088FE', '#00C49F', '#AF19FF'];

const RADIAN = Math.PI / 180;

const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  if (percent < 0.05) return null; // Don't render label for small slices

  return (
    <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="font-bold text-sm">
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

const ShareOfShelfChart = ({ data }: ShareOfShelfChartProps) => {
  if (!data || data.length === 0) {
     return (
      <div className="flex items-center justify-center h-[350px] bg-slate-50 rounded-xl border border-dashed border-slate-300">
        <div className="text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-slate-600">No Chart Data</h3>
            <p className="mt-1 text-sm text-slate-500">Analysis results will appear here.</p>
        </div>
      </div>
    );
  }

  const chartData = data.map(item => ({ name: item.brand, value: item.share }));

  return (
    <div className="w-full h-[350px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={renderCustomizedLabel}
            outerRadius={120}
            innerRadius={70}
            fill="#8884d8"
            dataKey="value"
            nameKey="name"
            paddingAngle={3}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="white" strokeWidth={2} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => [`${value.toFixed(1)}%`, 'Share']}
            contentStyle={{
                borderRadius: '0.75rem',
                borderColor: '#e2e8f0',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
            }}
           />
          <Legend iconType="circle" wrapperStyle={{paddingTop: '20px'}} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ShareOfShelfChart;