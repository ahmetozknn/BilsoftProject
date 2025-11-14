// Home.jsx
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  ClipboardDocumentListIcon,
  Cog6ToothIcon,
  BuildingOfficeIcon,
  TruckIcon,
  UserGroupIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';

// ----------------- QuickStats -----------------
const QuickStats = ({ type, role }) => {
  const [statsData, setStatsData] = useState({
    companyBranches: 0,
    companyVehicles: 0,
    pendingReports: 0,
    staffCount: 0,
    tasksToday: 0,
    myTasksPending: 0,
    myUpcomingMaintenances: 0,
    myTasksThisWeek: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        if (type === "firma") {
          const [branchesRes, vehiclesRes, reportsRes] = await Promise.all([
            axios.get("/api/branches/count"),
            axios.get("/api/vehicles/count"),
            axios.get("/api/reports/pending/count"),
          ]);
          setStatsData({
            ...statsData,
            companyBranches: branchesRes.data.count,
            companyVehicles: vehiclesRes.data.count,
            pendingReports: reportsRes.data.count,
          });
        } else if (type === "companyUser") {
          if (role === "manager") {
            const [staffRes, tasksRes] = await Promise.all([
              axios.get("/api/staff/count"),
              axios.get("/api/tasks/today/count"),
            ]);
            setStatsData({
              ...statsData,
              staffCount: staffRes.data.count,
              tasksToday: tasksRes.data.count,
            });
          } else if (role === "staff") {
            const [myTasksRes, myMaintRes, myTasksWeekRes] = await Promise.all([
              axios.get("/api/my-tasks/pending/count"),
              axios.get("/api/my-maintenances/upcoming/count"),
              axios.get("/api/my-tasks/this-week/count"),
            ]);
            setStatsData({
              ...statsData,
              myTasksPending: myTasksRes.data.count,
              myUpcomingMaintenances: myMaintRes.data.count,
              myTasksThisWeek: myTasksWeekRes.data.count,
            });
          }
        }
      } catch (error) {
        console.error("İstatistikler çekilemedi:", error);
      }
    };

    fetchStats();
  }, [type, role]);

  const stats = {
    company: [
      { id: 1, name: "Toplam Şube Sayısı", stat: statsData.companyBranches, icon: BuildingOfficeIcon, href: "/branches", color: "text-blue-600", bg: "bg-blue-50" },
      { id: 2, name: "Tüm Araç Sayısı", stat: statsData.companyVehicles, icon: TruckIcon, href: "/vehicles", color: "text-orange-600", bg: "bg-orange-50" },
      { id: 3, name: "Görevler", stat: statsData.pendingReports, icon: ChartBarIcon, href: "/tasks", color: "text-red-600", bg: "bg-red-50" },
    ],
    manager: [
      { id: 1, name: "Şubedeki Personel", stat: statsData.staffCount, icon: UserGroupIcon, href: "/staff-list", color: "text-green-600", bg: "bg-green-50" },
      { id: 2, name: "Araç Durumu", stat: 3, icon: Cog6ToothIcon, href: "/vehicles", color: "text-red-600", bg: "bg-red-50" },
      { id: 3, name: "Tamamlanan İşler (Bugün)", stat: statsData.tasksToday, icon: ClipboardDocumentListIcon, href: "/tasks", color: "text-blue-600", bg: "bg-blue-50" },
    ],
    staff: [
      { id: 1, name: "Bekleyen Görevlerim", stat: statsData.myTasksPending, icon: ClipboardDocumentListIcon, href: "/tasks", color: "text-red-600", bg: "bg-red-50" },
      { id: 2, name: "Yaklaşan Bakım (Araçlarım)", stat: statsData.myUpcomingMaintenances, icon: TruckIcon, href: "/upcoming", color: "text-orange-600", bg: "bg-orange-50" },
      { id: 3, name: "Tamamlanan İşler (Bu Hafta)", stat: statsData.myTasksThisWeek, icon: ChartBarIcon, href: "/tasks-history", color: "text-green-600", bg: "bg-green-50" },
    ],
  };

  let selectedStats = [];
  if (type === "firma") selectedStats = stats.company;
  else if (type === "companyUser") selectedStats = stats[role] || [];

  if (!selectedStats.length) return null;

  return (
    <div className="mt-8">
      <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Hızlı İstatistikler</h2>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        {selectedStats.map((item) => (
          <div key={item.id} className="bg-white p-5 rounded-xl shadow-lg hover:shadow-xl transition duration-300 transform hover:scale-[1.02] border border-gray-100">
            <Link to={item.href} className="focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 block">
              <div className="flex items-center">
                <span className={`p-3 rounded-full ${item.bg} ${item.color}`}>
                  <item.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500 truncate">{item.name}</p>
                  <p className="mt-1 text-3xl font-bold text-gray-900">{item.stat}</p>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
};

// ----------------- QuickCard -----------------
const QuickCard = ({ title, description, link, icon: Icon, colorClass, shadowClass }) => (
  <Link
    to={link}
    className={`flex flex-col p-6 rounded-xl ${colorClass} text-white shadow-xl ${shadowClass} hover:opacity-95 transition duration-300 transform hover:-translate-y-1`}
  >
    <div className="flex items-center justify-between">
      <h3 className="text-xl font-bold">{title}</h3>
      {Icon && <Icon className="h-8 w-8 opacity-75" />}
    </div>
    <p className="mt-3 text-sm opacity-90 flex-grow">{description}</p>
    <span className="mt-4 text-xs font-semibold uppercase tracking-wider self-start border-b border-opacity-50 pb-0.5">Git →</span>
  </Link>
);

// ----------------- InfoCard -----------------
const InfoCard = ({ title, description, link, icon: Icon, color }) => (
  <Link to={link} className="block bg-white p-5 rounded-xl shadow-md border border-gray-200 hover:shadow-lg transition duration-300">
    <div className="flex items-start">
      {Icon && <Icon className={`h-6 w-6 mr-3 ${color}`} />}
      <div>
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>
    </div>
  </Link>
);

// ----------------- Home Component -----------------
const Home = ({ user }) => {
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    if (user) {
      setCurrentUser(user);
      setLoading(false);
    }
  }, [user]);

  if (loading || !currentUser) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <p>Veriler yükleniyor...</p>
      </div>
    );
  }

  // ----------------- Role Quick Links -----------------
  const getRoleQuickLinks = () => {
    if (currentUser.type === "firma") {
      return [
        { title: "Yeni Şube Ekle", description: "Sisteme yeni bir şube/lokasyon tanımlayın.", link: "/add-branch", icon: BuildingOfficeIcon, colorClass: "bg-[#003B95]", shadowClass: "shadow-[#003B95]/40" },
        { title: "Personelleri Görüntüle", description: "Tüm firma genelinde personellerinizi görüntüleyin.", link: "/staffs", icon: BuildingOfficeIcon, colorClass: "bg-[#F48220]", shadowClass: "shadow-[#F48220]/40" },
        { title: "Firmanın Özetini Görüntüleyin", description: "Firmanızın özetlerini inceleyin.", link: "/dashboard", icon: BuildingOfficeIcon, colorClass: "bg-gray-700", shadowClass: "shadow-gray-700/40" },
      ];
    } else if (currentUser.type === "bireysel") { // bireysel kullanıcı
    return [
      { title: "Araçlarım", description: "Kendi araçlarınızı görüntüleyin.", link: "/my-vehicles", icon: TruckIcon, colorClass: "bg-[#003B95]", shadowClass: "shadow-[#003B95]/40" },
      { title: "Sigortalarım", description: "Araçlarınızın sigorta bilgilerini kontrol edin.", link: "/insurance", icon: UserGroupIcon, colorClass: "bg-[#F48220]", shadowClass: "shadow-[#F48220]/40" },
      { title: "Muayenelerim", description: "Araçlarınızın muayene bilgilerini görüntüleyin.", link: "/my-inspections", icon: Cog6ToothIcon, colorClass: "bg-green-600", shadowClass: "shadow-green-600/40" },
      
    ];
  }
    
    else if (currentUser.type === "companyUser") {
      if (currentUser.role === "manager") {
        return [
          { title: "Sigortalar Listesi", description: "Şubenizdeki araçların sigortlarını görüntüleyin ve yönetin.", link: "/insurances", icon: UserGroupIcon, colorClass: "bg-[#003B95]", shadowClass: "shadow-[#003B95]/40" },
          { title: "Araç Durumu", description: "Şubenize ait araçların güncel durumunu kontrol edin.", link: "/vehicles", icon: TruckIcon, colorClass: "bg-[#F48220]", shadowClass: "shadow-[#F48220]/40" },
          { title: "Bakım Planlama", description: "Yaklaşan bakımlar için personel ataması yapın.", link: "/maintenances", icon: Cog6ToothIcon, colorClass: "bg-green-600", shadowClass: "shadow-green-600/40" },
        ];
      } else if (currentUser.role === "staff") {
        return [
          { title: "Günlük Görevlerim", description: "Size atanan bekleyen ve tamamlanmış görevleri görün.", link: "/tasks", icon: ClipboardDocumentListIcon, colorClass: "bg-[#003B95]", shadowClass: "shadow-[#003B95]/40" },
          { title: "Yaklaşan Bakımlar", description: "Sorumlu olduğunuz araçların bakım tarihlerini kontrol edin.", link: "/upcoming", icon: Cog6ToothIcon, colorClass: "bg-[#F48220]", shadowClass: "shadow-[#F48220]/40" },
          { title: "Araç Detayları", description: "Atanmış olduğunuz araçların sigorta/muayene bilgilerini inceleyin.", link: "/my-vehicles", icon: TruckIcon, colorClass: "bg-red-500", shadowClass: "shadow-red-500/40" },
        ];
      }
    }
    return [];
  };

  const roleLinks = getRoleQuickLinks();

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-10 bg-gray-50 min-h-screen">
      {/* Karşılama */}
      <header className="bg-white p-6 rounded-xl shadow-lg border-t-4 border-[#003B95]">
        <h1 className="text-4xl font-extrabold text-[#003B95] mb-2">
          👋 Hoşgeldin{currentUser.name || ""}!
        </h1>
      </header>

      {/* Hızlı İstatistikler */}
      <QuickStats type={currentUser.type} role={currentUser.role} />

      {/* Hızlı İşlemler */}
      {roleLinks.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Hızlı İşlemler</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {roleLinks.map((item, index) => (
              <QuickCard key={index} {...item} />
            ))}
          </div>
        </section>
      )}

      {/* Ek Bilgi Kartları */}
      <section className="mt-10">
        <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Ek Bilgiler & Kaynaklar</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          
          <InfoCard title="Ayarlarım" description="Kişisel bilgilerinizi ve bildirim tercihlerini güncelleyin." link="/profile" icon={Cog6ToothIcon} color="text-gray-600"/>
         
        </div>
      </section>
    </div>
  );
};

export default Home;
