import { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { MonthlySeriesPoint } from '../../utils/calculations';

Chart.register(
  BarController,
  BarElement,
  DoughnutController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

export function MonthlyBarChart({
  data,
  height = 200,
}: {
  data: MonthlySeriesPoint[];
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const maxVal = Math.max(...data.map((d) => d.coins), 20);
    const suggestedMax = Math.ceil((maxVal * 1.2) / 10) * 10;

    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            label: 'Coins',
            data: data.map((d) => d.coins),
            backgroundColor: '#2563EB',
            hoverBackgroundColor: '#1D4ED8',
            borderRadius: { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 },
            borderSkipped: false,
            barPercentage: 0.62,
            categoryPercentage: 0.72,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 420 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#172554',
            titleColor: '#F8FAFC',
            bodyColor: '#FDE047',
            padding: 10,
            cornerRadius: 8,
            displayColors: false,
            callbacks: {
              label: (ctx) => `${ctx.parsed.y} Coins`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: '#64748B',
              font: { family: "'Roboto', sans-serif", size: 12, weight: 500 },
            },
          },
          y: {
            beginAtZero: true,
            suggestedMax,
            border: { display: false },
            grid: {
              color: 'rgba(226, 232, 240, 0.85)',
            },
            ticks: {
              color: '#64748B',
              maxTicksLimit: 5,
              font: { family: "'Roboto', sans-serif", size: 11, weight: 500 },
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, config);

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data]);

  return (
    <div style={{ height }} className="relative w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

export function StudentsDonutChart({
  activeCount,
  inactiveCount,
}: {
  activeCount: number;
  inactiveCount: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);
  const total = activeCount + inactiveCount;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const config: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: ['Active', 'Inactive'],
        datasets: [
          {
            data: total > 0 ? [activeCount, inactiveCount] : [1, 0],
            backgroundColor: ['#2563EB', '#CBD5E1'],
            hoverBackgroundColor: ['#1D4ED8', '#94A3B8'],
            borderWidth: 0,
            hoverOffset: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        rotation: -18,
        animation: { duration: 400 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#172554',
            padding: 9,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${ctx.parsed} students`,
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, config);

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [activeCount, inactiveCount, total]);

  return (
    <div className="relative w-36 h-36 max-w-full mx-auto shrink-0 overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-3xl font-extrabold text-[#172554] leading-none tabular-nums">
          {total}
        </span>
        <span className="text-xs font-medium text-[#64748B] mt-1">Students</span>
      </div>
    </div>
  );
}

export function ActivityDistributionChart({
  items,
  height = 230,
}: {
  items: { activityName: string; totalCoins: number; count: number }[];
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const palette = ['#2563EB', '#7C3AED', '#0D9488', '#EA580C', '#EAB308', '#0284C7', '#16A34A', '#6366F1'];

    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: items.map((i) => i.activityName),
        datasets: [
          {
            label: 'Total Coins',
            data: items.map((i) => i.totalCoins),
            backgroundColor: items.map((_, idx) => palette[idx % palette.length]),
            borderRadius: 6,
            barThickness: 18,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 400 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#172554',
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => {
                const item = items[ctx.dataIndex];
                return ` ${ctx.parsed.x} Coins (${item?.count ?? 0} awards)`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: 'rgba(226, 232, 240, 0.7)' },
            ticks: { color: '#64748B', font: { size: 11 } },
          },
          y: {
            border: { display: false },
            grid: { display: false },
            ticks: {
              color: '#1E293B',
              font: { family: "'Roboto', sans-serif", size: 12, weight: 600 },
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, config);

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [items]);

  if (items.length === 0) {
    return (
      <div
        style={{ height }}
        className="w-full flex items-center justify-center rounded-xl bg-slate-50/70 border border-dashed border-slate-200 text-xs font-medium text-[#64748B]"
      >
        No activity awards recorded yet.
      </div>
    );
  }

  return (
    <div style={{ height }} className="relative w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}
