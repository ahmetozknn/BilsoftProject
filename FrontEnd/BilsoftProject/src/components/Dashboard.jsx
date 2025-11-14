"use client"

import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { ArrowPathIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline";

const PRIMARY_BLUE = "#003B95";
const ACCENT_ORANGE = "#F48220";
const COLORS = [PRIMARY_BLUE, ACCENT_ORANGE, "#34d399"]; // primary, accent, ve üçüncü renk

// =========================================================
// 1. ÖZET KART (Responsive)
// =========================================================
const SummaryCard = ({ title, value, color }) => (
  <div className={`p-4 rounded-xl shadow-lg border border-opacity-70`} style={{ borderColor: color, backgroundColor: "#f0f4f8" }}>
    <h3 className="text-sm font-medium" style={{ color }}>{title}</h3>
    <p className="text-2xl sm:text-3xl font-bold mt-1" style={{ color }}>{value}</p>
  </div>
);

// =========================================================
// 2. YAKLAŞAN UYARILAR BAR CHART (Responsive)
// =========================================================
const UpcomingBarChart = ({ title, data, color, dateKey }) => {
  const chartData = data.map((d) => ({
    plate: d.vehicle__plate,
    daysLeft: Math.max(Math.ceil((new Date(d[dateKey]) - new Date()) / (1000 * 60 * 60 * 24)), 0),
  })).sort((a, b) => a.daysLeft - b.daysLeft); // Kalan gün sayısına göre sırala

  // İlk 5 veriyi al
  const limitedData = chartData.slice(0, 5);

  return (
    <div className="bg-white rounded-xl p-4 sm:p-6 shadow-xl h-full min-h-[350px]">
      <h3 className="text-lg font-bold mb-3 flex items-center gap-2" style={{ color: PRIMARY_BLUE }}>
        <ExclamationTriangleIcon className="h-5 w-5" style={{ color: ACCENT_ORANGE }} /> {title}
      </h3>
      {limitedData.length > 0 ? (
        <ResponsiveContainer width="100%" height="80%">
          <BarChart data={limitedData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            {/* Plakaları Dikeyde Göster */}
            <XAxis type="number" label={{ value: "Kalan Gün", position: 'insideBottom', fill: '#6b7280', offset: 0 }} />
            <YAxis dataKey="plate" type="category" /> 
            <Tooltip />
            <Bar dataKey="daysLeft" fill={color} radius={[4, 4, 0, 0]} name="Kalan Gün" />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <p className="text-gray-500 italic text-sm p-4 bg-gray-50 rounded-lg">Yaklaşan kayıt bulunmuyor.</p>
      )}
    </div>
  );
};


const Dashboard = ({ user }) => {
  const token = localStorage.getItem("access_token");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get("http://127.0.0.1:8000/api/dashboard/", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setStats(res.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Dashboard verileri alınamadı:", err);
        setLoading(false);
      });
  }, [token]);

  if (loading)
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <div className="flex items-center space-x-2 text-primary font-medium text-lg">
          <ArrowPathIcon className="animate-spin h-6 w-6" style={{ color: PRIMARY_BLUE }} />
          <span>Veriler Yükleniyor...</span>
        </div>
      </div>
    );

  if (!stats)
    return (
      <div className="text-center mt-10 text-lg text-red-600 font-bold bg-red-50 p-4 rounded-lg shadow-md mx-4">
        Veri bulunamadı veya yetkiniz yok.
      </div>
    );

  const maintenanceData = stats.monthly_stats || [];
  const upcomingInspections = stats.upcoming_inspections_list || [];
  const upcomingInsurances = stats.upcoming_insurances_list || [];

  const title =
    user?.role === "company"
      ? "Firma Özeti"
      : user?.role === "manager"
      ? "Şube Müdürü Özeti"
      : "Kontrol Paneli"; // Varsayılan Başlık

  return (
    <div className="container mx-auto p-4 md:p-8 space-y-8">
      <h2 className="text-2xl font-extrabold mb-6 border-b pb-2" style={{ color: PRIMARY_BLUE, borderColor: PRIMARY_BLUE }}>{title}</h2>

      {/* Özet Kartlar (Responsive Grid) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <SummaryCard title="Toplam Araç" value={stats.total_vehicles} color={PRIMARY_BLUE} />
        <SummaryCard title="Bakım Sayısı" value={stats.total_maintenances} color="#34d399" />
        <SummaryCard title="Sigorta Sayısı" value={stats.total_insurances} color={ACCENT_ORANGE} />
        <SummaryCard title="Muayene Sayısı" value={stats.total_inspections} color="#f87171" />
      </div>

      {/* Combo Chart: Aylık Bakım & Ortalama Maliyet */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-2xl">
        <h3 className="text-lg font-bold mb-4" style={{ color: PRIMARY_BLUE }}>Aylık Bakım Sayısı & Ortalama Maliyet</h3>
        {maintenanceData.length > 0 ? (
          <ResponsiveContainer width="100%" height={350}>
            <ComposedChart data={maintenanceData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 12 }} />
              <YAxis 
                yAxisId="left" 
                tick={{ fill: PRIMARY_BLUE, fontSize: 12 }} 
                label={{ value: "Bakım Sayısı", angle: -90, position: "insideLeft", fill: PRIMARY_BLUE, dx: -5 }} 
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tickFormatter={(value) => `${(value / 1000).toFixed(0)}k ₺`}
                tick={{ fill: ACCENT_ORANGE, fontSize: 12 }}
                label={{ value: "Ortalama Maliyet", angle: 90, position: "insideRight", fill: ACCENT_ORANGE, dx: 5 }}
              />
              <Tooltip />
              <Legend wrapperStyle={{ paddingTop: '10px' }} />
              <Bar yAxisId="left" dataKey="Bakım Sayısı" barSize={25} fill={PRIMARY_BLUE} radius={[4, 4, 0, 0]} />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="Ortalama Maliyet"
                stroke={ACCENT_ORANGE}
                strokeWidth={3}
                dot={{ r: 5 }}
                activeDot={{ r: 8 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-gray-500 italic p-4 bg-gray-50 rounded-lg">Henüz aylık bakım verisi mevcut değil.</p>
        )}
      </div>

      {/* Pie Chart: Genel Durum (Responsive) */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-2xl">
        <h3 className="text-lg font-bold mb-4" style={{ color: PRIMARY_BLUE }}>Genel Durum Dağılımı</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={[
                { name: "Bakım", value: stats.total_maintenances },
                { name: "Sigorta", value: stats.total_insurances },
                { name: "Muayene", value: stats.total_inspections },
              ]}
              cx="50%"
              cy="50%"
              outerRadius={80} // Mobil için biraz küçültüldü
              labelLine={false}
              label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
              dataKey="value"
            >
              {COLORS.map((color, index) => (
                <Cell key={`cell-${index}`} fill={color} />
              ))}
            </Pie>
            <Tooltip />
            <Legend layout="horizontal" align="center" verticalAlign="bottom" wrapperStyle={{ paddingTop: '20px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Yaklaşan Sigorta & Muayene (Responsive Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
        <UpcomingBarChart
          title="Yaklaşan Muayeneler (İlk 5)"
          data={upcomingInspections}
          color={ACCENT_ORANGE}
          dateKey="next_inspection_date"
        />
        <UpcomingBarChart
          title="Yaklaşan Sigortalar (İlk 5)"
          data={upcomingInsurances}
          color={ACCENT_ORANGE}
          dateKey="end_date"
        />
      </div>
    </div>
  );
};

export default Dashboard;