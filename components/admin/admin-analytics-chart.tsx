"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type AdminChartPoint = {
  label: string;
  count: number;
};

export function AdminAnalyticsChart({
  data,
  label,
}: {
  data: AdminChartPoint[];
  label: string;
}) {
  return (
    <div aria-label={label} className="h-64 w-full" role="img">
      {data.length === 0 ? (
        <p className="grid h-full place-items-center text-sm text-[#718071]">More activity will fill this chart in.</p>
      ) : (
        <ResponsiveContainer height="100%" width="100%">
          <BarChart data={data} margin={{ top: 8, right: 6, left: -18, bottom: 4 }}>
            <CartesianGrid stroke="#e6eadf" strokeDasharray="3 3" vertical={false} />
            <XAxis axisLine={false} dataKey="label" tick={{ fill: "#718071", fontSize: 11 }} tickLine={false} />
            <YAxis allowDecimals={false} axisLine={false} tick={{ fill: "#8a9487", fontSize: 11 }} tickLine={false} />
            <Tooltip
              contentStyle={{ border: "1px solid #e6eadf", borderRadius: 12, color: "#173c30" }}
              cursor={{ fill: "#f4f4ed" }}
            />
            <Bar dataKey="count" fill="#6d8b63" name="Count" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
