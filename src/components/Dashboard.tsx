import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { Stats, Pothole } from '../types';
import { AlertTriangle, Clock, Eye, CheckCircle, Smartphone } from 'lucide-react';

export default function Dashboard({ stats, potholes }: { stats: Stats | null, potholes: Pothole[] }) {
  if (!stats) return <div className="animate-pulse flex items-center justify-center p-20 font-mono text-xs">COMM_NODE_SYST_INIT...</div>;

  const severityData = Object.entries(stats?.bySeverity || {}).map(([name, value]) => ({ name, value }));
  const routeData = Object.entries(stats?.byRoute || {}).map(([name, value]) => ({ name, value }));
  
  const COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981'];

  return (
    <div className="space-y-6">
      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard 
          label="TOTAL DETECTED" 
          value={stats.total} 
          sub="LIVE_FEED"
        />
        <StatCard 
          label="PENDING ACTION" 
          value={stats.sentToGcc} 
          sub="GCC_L1"
          highlight="bg-amber-100/50"
        />
        <StatCard 
          label="VIEWED" 
          value={stats.viewed} 
          sub="GCC_L2"
        />
        <StatCard 
          label="RESOLVED 24H" 
          value={stats.resolved} 
          sub="MAINTENANCE"
          highlight="bg-green-100/50"
        />
        <StatCard 
          label="AVG CONFIDENCE" 
          value={`${Math.round(potholes.reduce((acc, p) => acc + p.confidence, 0) / (potholes.length || 1) * 100)}%`} 
          sub="MODEL_V4"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Severity Distribution */}
        <div className="lg:col-span-1 border border-brand-text bg-white p-6">
          <h3 className="font-serif italic text-[11px] opacity-50 uppercase mb-6 tracking-widest">Severity Distribution</h3>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="#141414"
                  strokeWidth={1}
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#141414', border: 'none', color: '#E4E3E0', fontFamily: 'monospace', fontSize: '10px' }}
                  itemStyle={{ color: '#E4E3E0' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4 text-[9px] font-mono font-bold uppercase">
            {severityData.map((s, i) => (
              <div key={s.name} className="flex flex-col border border-brand-text p-2 items-center">
                <span style={{ color: COLORS[i] }}>{s.name}</span>
                <span className="opacity-40">{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Route Statistics */}
        <div className="lg:col-span-2 border border-brand-text bg-white p-6">
          <h3 className="font-serif italic text-[11px] opacity-50 uppercase mb-6 tracking-widest">Route-wise Distribution</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={routeData}>
                <CartesianGrid strokeDasharray="2 2" stroke="#14141422" vertical={false} />
                <XAxis dataKey="name" axisLine={{ stroke: '#141414' }} tickLine={false} tick={{ fontSize: 10, fill: '#141414', fontFamily: 'monospace' }} />
                <YAxis axisLine={{ stroke: '#141414' }} tickLine={false} tick={{ fontSize: 10, fill: '#141414', fontFamily: 'monospace' }} />
                <Tooltip 
                  cursor={{ fill: '#14141411' }}
                  contentStyle={{ backgroundColor: '#141414', border: 'none', color: '#E4E3E0', fontFamily: 'monospace', fontSize: '10px' }}
                />
                <Bar dataKey="value" fill="#141414" radius={0} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, highlight }: { label: string, value: string | number, sub: string, highlight?: string }) {
  return (
    <div className={`border border-brand-text p-4 flex flex-col justify-between ${highlight || 'bg-white'}`}>
      <div className="font-serif italic text-[11px] opacity-50 mb-4">{label}</div>
      <div>
        <div className="text-3xl font-mono font-bold tracking-tighter leading-none mb-1">{value}</div>
        <div className="text-[9px] font-mono opacity-40">{sub}</div>
      </div>
    </div>
  );
}
