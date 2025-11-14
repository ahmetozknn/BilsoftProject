import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// Ekran boyutlarına göre farklı bir tablo gösterimi için VehicleCard bileşeni ekleyelim (aşağıda tanımı var)

const VehicleList = ({ user }) => {
  const token = localStorage.getItem("access_token");
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      // Eğer token yoksa, belki kullanıcıyı login sayfasına yönlendirebiliriz.
      // navigate("/login");
      setLoading(false); // Yüklemeyi sonlandır ki sonsuz yüklenme olmasın
      return;
    }

    const fetchVehicles = async () => {
      try {
        const res = await axios.get("/api/vehicles/", {
          headers: { Authorization: `Bearer ${token}` },
        });
        console.log("🚀 Araçlar:", res.data);
        setVehicles(res.data);
      } catch (err) {
        console.error("Araçlar alınamadı:", err.response?.data || err.message);
        setVehicles([]);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, [token, navigate]); // navigate'i de dependency listesine ekleyelim

  if (loading)
    return (
      <p className="text-primary font-semibold text-center mt-6 text-lg">
        Yükleniyor...
      </p>
    );

  return (
    // 'container mx-auto' yerine 'w-full md:max-w-6xl' gibi bir şey kullanabiliriz
    // Ya da sadece 'container mx-auto' bırakıp padding'i ayarlayabiliriz.
    <div className="container mx-auto p-4 md:p-6 lg:p-8">
      
      {/* BAŞLIK ve BUTON */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b pb-4 border-primary/50">
        <h2 className="text-xl sm:text-2xl font-extrabold text-primary mb-3 sm:mb-0">
          {user?.type === "firma" ? "Araçlar" : "Araçlarım"}
        </h2>

        {user?.type !== "companyUser" && (
          <button
            onClick={() => navigate("/add-vehicle")}
            // Buton için responsive ayarlar
            className="w-full sm:w-auto bg-accent text-white px-6 py-2 rounded-xl shadow-lg hover:bg-primary transition duration-300 transform hover:scale-105 text-sm font-medium"
          >
            + Yeni Araç Ekle
          </button>
        )}
      </div>

      {/* ARAÇ LİSTESİ */}
      {vehicles.length === 0 ? (
        <p className="bg-blue-50 border border-blue-200 p-4 rounded-lg text-blue-800 font-medium shadow-sm">
          Henüz kayıtlı araç bulunmamaktadır.
        </p>
      ) : (
        <>
          {/* BÜYÜK EKRANLAR İÇİN TABLO (sm ve üzeri) */}
          <div className="hidden sm:block overflow-x-auto shadow-2xl rounded-xl">
            <table className="min-w-full bg-white rounded-xl divide-y divide-gray-200">
              <thead>
                <tr className="bg-primary text-white text-left text-xs font-bold uppercase tracking-wider">
                  <th className="px-4 py-3 rounded-tl-xl w-[15%]">Plaka</th>
                  <th className="px-4 py-3 w-[15%]">Marka</th>
                  <th className="px-4 py-3 w-[15%]">Model</th>
                  <th className="px-4 py-3 w-[10%]">Yıl</th>
                  <th className="px-4 py-3 w-[10%]">KM</th>
                  <th className="px-4 py-3 w-[15%]">Yakıt Tipi</th>
                  <th className="px-4 py-3 rounded-tr-xl w-[20%]">Araç Sahibi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {vehicles.map((v, index) => (
                  <tr
                    key={v.id}
                    className={`transition duration-150 ${
                      index % 2 === 0 ? "bg-gray-50" : "bg-white"
                    } hover:bg-accent hover:bg-opacity-10`}
                  >
                    <td className="px-4 py-3 font-semibold text-primary text-sm whitespace-nowrap">{v.plate}</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">{v.brand}</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">{v.model}</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">{v.year}</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">{v.current_km}</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">{v.fuel_type}</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                      {v.added_by_user
                        ? `${v.added_by_user.first_name} ${v.added_by_user.last_name}`
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* KÜÇÜK EKRANLAR İÇİN KART LİSTESİ (768px'in altı) */}
          <div className="sm:hidden grid grid-cols-1 gap-4">
            {vehicles.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// Mobil cihazlar için özel kart görünümü
const VehicleCard = ({ vehicle }) => {
  return (
    <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100 transform hover:shadow-xl transition duration-300">
      <div className="flex justify-between items-start border-b pb-2 mb-2">
        <h3 className="text-xl font-bold text-primary">{vehicle.plate}</h3>
        <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
          {vehicle.brand} {vehicle.model}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-y-2 text-sm">
        <div className="font-semibold text-gray-700">Model Yılı:</div>
        <div className="text-right text-gray-600">{vehicle.year}</div>
        
        <div className="font-semibold text-gray-700">KM:</div>
        <div className="text-right text-gray-600">{vehicle.current_km}</div>
        
        <div className="font-semibold text-gray-700">Yakıt Tipi:</div>
        <div className="text-right text-gray-600">{vehicle.fuel_type}</div>

        <div className="font-semibold text-gray-700 border-t pt-2 mt-2 col-span-2">Araç Sahibi:</div>
        <div className="text-right text-gray-600 col-span-2">
          {vehicle.added_by_user
            ? `${vehicle.added_by_user.first_name} ${vehicle.added_by_user.last_name}`
            : "-"}
        </div>
      </div>
    </div>
  );
};

export default VehicleList;