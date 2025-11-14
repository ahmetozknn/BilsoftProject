import React, { useEffect, useState } from "react";
import axios from "axios";
import { PencilIcon, TrashIcon, XMarkIcon, WrenchIcon } from "@heroicons/react/24/outline";

// 🆕 Mobil cihazlar için özel kart bileşeni
const MaintenanceCard = ({ item, canEdit, canDelete, handleEdit, handleDelete }) => {
  const nextMaintenanceDate = item.next_maintenance_date ? new Date(item.next_maintenance_date) : null;
  const today = new Date();
  
  let statusClass = "text-green-600 bg-green-100";
  let statusText = "Planlandı";
  
  if (nextMaintenanceDate) {
      const daysLeft = Math.ceil((nextMaintenanceDate - today) / (1000 * 60 * 60 * 24));
      
      if (nextMaintenanceDate < today) {
          statusClass = "text-red-600 bg-red-100";
          statusText = "GÜNÜ GEÇTİ";
      } else if (daysLeft < 30) {
          statusClass = "text-yellow-600 bg-yellow-100";
          statusText = `${daysLeft} gün kaldı`;
      } else {
          statusText = `${daysLeft} gün kaldı`;
      }
  }

  return (
    <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100 transform hover:shadow-xl transition duration-300">
      <div className="flex justify-between items-start border-b pb-2 mb-2">
        <h3 className="text-lg font-bold text-primary">
          {item.vehicle?.plate} - Bakım
        </h3>
        {/* Responsive Süre Durumu Gösterimi */}
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${statusClass} whitespace-nowrap`}>
          {statusText}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-y-2 text-sm">
        <div className="font-semibold text-gray-700">Marka/Model:</div>
        <div className="text-right text-gray-600">
          {item.vehicle?.brand} / {item.vehicle?.model}
        </div>
        
        <div className="font-semibold text-gray-700">Son Bakım:</div>
        <div className="text-right text-gray-600">{item.maintenance_date}</div>
        
        <div className="font-semibold text-gray-700">Sonraki Bakım:</div>
        <div className="text-right text-gray-600">{item.next_maintenance_date || "-"}</div>
        
        <div className="font-semibold text-gray-700 border-t pt-2 mt-2 col-span-2">Maliyet:</div>
        <div className="text-right text-lg font-bold text-accent col-span-2">
          {item.cost ? `${item.cost} ₺` : "-"}
        </div>
        
        <div className="font-semibold text-gray-700 mt-2 col-span-2">Açıklama:</div>
        <div className="text-gray-600 col-span-2 text-xs italic border-t pt-2">
          {item.description || "Açıklama girilmemiş."}
        </div>
      </div>
      
      {/* Aksiyon Butonları */}
      {(canEdit || canDelete) && (
        <div className="flex justify-end mt-4 border-t pt-3 space-x-2">
          {canEdit && (
            <button
              onClick={() => handleEdit(item)}
              className="text-blue-600 hover:text-blue-800 p-2 rounded-full transition duration-300"
              aria-label="Düzenle"
            >
              <PencilIcon className="h-5 w-5" />
            </button>
          )}
          {canDelete && (
            <button
              onClick={() => handleDelete(item.id)}
              className="text-red-600 hover:text-red-800 p-2 rounded-full transition duration-300"
              aria-label="Sil"
            >
              <TrashIcon className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};


const MaintenanceList = ({ user }) => {
  const token = localStorage.getItem("access_token");
  const [maintenances, setMaintenances] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const [maintenance, setMaintenance] = useState({
    vehicle: "",
    maintenance_date: "",
    next_maintenance_date: "",
    description: "",
    cost: "",
  });

  // API URL'lerini dinamik/doğru hale getirelim (local port kullanımı önerilmez)
  const BASE_URL = "/api"; 

  // 🔹 Verileri çek (Aynı kaldı)
  useEffect(() => {
    const fetchData = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const vehicleRes = await axios.get(`${BASE_URL}/vehicles/`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const maintenanceRes = await axios.get(
          `${BASE_URL}/maintenances/`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        let maintData = maintenanceRes.data;
        // user?.role kontrolü yerine user?.type kontrolü daha uygun (önceki bileşenlere göre)
        if (user?.type === "companyUser" && user?.branchId) {
           // CompanyUser sadece kendi şubesindeki araçların bakımlarını görmeli
           const branchVehicleIds = vehicleRes.data.filter(v => v.branch === user.branchId).map(v => v.id);
           maintData = maintData.filter((m) => branchVehicleIds.includes(m.vehicle));
        }


        setVehicles(vehicleRes.data);
        setMaintenances(maintData);
        setLoading(false);
      } catch (err) {
        console.error("Veriler alınamadı:", err.response?.data || err.message);
        setLoading(false);
      }
    };
    fetchData();
  }, [token, user]);

  const handleChange = (e) =>
    setMaintenance({ ...maintenance, [e.target.name]: e.target.value });

  // 🔹 Ekle / Güncelle
  const handleSubmit = async () => {
    if (!maintenance.vehicle) {
      setErrorMessage("Araç seçmelisiniz.");
      return;
    }
    setErrorMessage("");

    const payload = {
      vehicle: maintenance.vehicle, // 'vehicle_id' yerine 'vehicle' kullanıldı
      maintenance_date: maintenance.maintenance_date,
      next_maintenance_date: maintenance.next_maintenance_date,
      description: maintenance.description,
      cost: maintenance.cost,
    };

    try {
      if (editMode) {
        await axios.put(
          `${BASE_URL}/maintenances/${selectedId}/`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert("Bakım başarıyla güncellendi!");
      } else {
        await axios.post(`${BASE_URL}/maintenances/`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert("Bakım başarıyla eklendi!");
      }

      setShowModal(false);
      setEditMode(false);
      setMaintenance({
        vehicle: "",
        maintenance_date: "",
        next_maintenance_date: "",
        description: "",
        cost: "",
      });

      // Verileri yeniden çek
      const maintenanceRes = await axios.get(`${BASE_URL}/maintenances/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMaintenances(maintenanceRes.data);
    } catch (err) {
      console.error(err.response?.data || err.message);
      setErrorMessage("İşlem başarısız, bilgileri kontrol edin.");
    }
  };

  // 🔹 Düzenle
  const handleEdit = (item) => {
    setMaintenance({
      vehicle: item.vehicle?.id || "",
      maintenance_date: item.maintenance_date,
      next_maintenance_date: item.next_maintenance_date,
      description: item.description,
      cost: item.cost,
    });
    setSelectedId(item.id);
    setEditMode(true);
    setShowModal(true);
  };

  // 🔹 Sil
  const handleDelete = async (id) => {
    if (!window.confirm("Bu bakımı silmek istediğine emin misin?")) return;
    try {
      await axios.delete(`${BASE_URL}/maintenances/${id}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMaintenances(maintenances.filter((x) => x.id !== id));
    } catch (err) {
      alert("Silme işlemi başarısız.");
    }
  };

  if (loading) return (
    <p className="text-primary font-semibold text-center mt-6 text-lg">
      Yükleniyor...
    </p>
  );

  const canAdd = user?.type === "bireysel";
  const canEdit = ["companyUser", "firma"].includes(user?.type);
  const canDelete = ["companyUser", "firma"].includes(user?.type);

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8">
      {/* 1. BAŞLIK ve BUTON (Responsive Düzenleme) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b pb-4 border-primary/50">
        <h2 className="text-2xl font-extrabold text-primary mb-3 sm:mb-0">
          Bakımlar
        </h2>

        {canAdd && (
          <button
            onClick={() => {
              setShowModal(true);
              setEditMode(false);
              setMaintenance({
                vehicle: "",
                maintenance_date: "",
                next_maintenance_date: "",
                description: "",
                cost: "",
              });
            }}
            // Buton mobil cihazlarda tam genişlikte
            className="w-full sm:w-auto bg-accent text-white px-6 py-2 rounded-xl shadow-lg hover:bg-primary transition duration-300 transform hover:scale-105 text-sm font-medium"
          >
            + Yeni Bakım Ekle
          </button>
        )}
      </div>

      {/* 2. MODAL FORMU (Responsive Modal) */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 transform transition-all duration-300 scale-100">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="text-xl font-bold text-primary">
                {editMode ? "Bakımı Düzenle" : "Yeni Bakım Ekle"}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-500 hover:text-red-600 p-1 rounded-full hover:bg-gray-100 transition"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            {errorMessage && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                <strong>Hata:</strong> {errorMessage}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4">
              <select
                name="vehicle"
                value={maintenance.vehicle}
                onChange={handleChange}
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition"
                required
              >
                <option value="">Araç Seç</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plate} - {v.brand} {v.model}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Bakım Tarihi */}
                  <label className="text-sm text-gray-500">
                      Son Bakım Tarihi
                      <input
                          type="date"
                          name="maintenance_date"
                          value={maintenance.maintenance_date}
                          onChange={handleChange}
                          className="border p-3 rounded-lg w-full mt-1 focus:ring-primary focus:border-primary transition"
                          required
                      />
                  </label>

                  {/* Sonraki Bakım Tarihi */}
                  <label className="text-sm text-gray-500">
                      Sonraki Bakım Tarihi
                      <input
                          type="date"
                          name="next_maintenance_date"
                          value={maintenance.next_maintenance_date}
                          onChange={handleChange}
                          className="border p-3 rounded-lg w-full mt-1 focus:ring-primary focus:border-primary transition"
                      />
                  </label>
              </div>

              <textarea
                name="description"
                placeholder="Bakım Açıklaması (Yapılan İşlemler)"
                value={maintenance.description}
                onChange={handleChange}
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition min-h-[100px]"
              />

              <input
                type="number"
                name="cost"
                placeholder="Maliyet (₺)"
                value={maintenance.cost}
                onChange={handleChange}
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition"
              />
            </div>

            <button
              onClick={handleSubmit}
              className="mt-6 w-full bg-accent text-white font-bold px-4 py-3 rounded-xl shadow-md hover:bg-primary transition duration-300"
            >
              {editMode ? "Bakımı Güncelle" : "Bakımı Kaydet"}
            </button>
          </div>
        </div>
      )}

      {/* 3. LİSTE GÖRÜNÜMÜ */}
      {maintenances.length === 0 ? (
        <p className="bg-gray-100 p-4 rounded-lg text-gray-600">
          Henüz kayıtlı bakım bulunmamaktadır.
        </p>
      ) : (
        <>
          {/* BÜYÜK EKRANLAR İÇİN TABLO (sm ve üzeri - hidden sm:block) */}
          <div className="hidden sm:block overflow-x-auto shadow-2xl rounded-xl mt-4">
            <table className="min-w-full bg-white rounded-xl divide-y divide-gray-200">
              <thead>
                <tr className="bg-primary text-white text-left text-xs font-bold uppercase tracking-wider">
                  <th className="px-4 py-3 w-1/12 rounded-tl-xl">Plaka</th>
                  <th className="px-4 py-3 w-2/12">Marka / Model</th>
                  <th className="px-4 py-3 w-2/12">Bakım Tarihi</th>
                  <th className="px-4 py-3 w-2/12">Sonraki Bakım</th>
                  <th className="px-4 py-3 w-2/12">Maliyet (₺)</th>
                  <th className="px-4 py-3 w-3/12">Açıklama</th>
                  {(canEdit || canDelete) && <th className="px-4 py-3 w-1/12 text-right rounded-tr-xl">İşlemler</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {maintenances.map((item, index) => (
                  <tr key={item.id} className={`transition duration-150 ${index % 2 === 0 ? "bg-gray-50" : "bg-white"} hover:bg-accent hover:bg-opacity-10 text-sm`}>
                    <td className="px-4 py-3 font-semibold text-primary">{item.vehicle?.plate}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {item.vehicle?.brand} / {item.vehicle?.model}
                    </td>
                    <td className="px-4 py-3">{item.maintenance_date}</td>
                    <td className="px-4 py-3 font-medium">
                      {item.next_maintenance_date || "-"}
                    </td>
                    <td className="px-4 py-3 font-bold text-accent whitespace-nowrap">
                      {item.cost ? `${item.cost} ₺` : "-"}
                    </td>
                    {/* Açıklama sütununda metni kısaltmak gerekebilir */}
                    <td className="px-4 py-3 text-gray-600 text-xs max-w-[200px] truncate">{item.description || "-"}</td>
                    
                    {(canEdit || canDelete) && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {canEdit && (
                          <button
                            onClick={() => handleEdit(item)}
                            className="text-blue-600 hover:text-blue-800 p-1 rounded-full transition duration-300"
                            aria-label="Düzenle"
                          >
                            <PencilIcon className="h-5 w-5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="text-red-600 hover:text-red-800 p-1 rounded-full transition duration-300 ml-1"
                            aria-label="Sil"
                          >
                            <TrashIcon className="h-5 w-5" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* KÜÇÜK EKRANLAR İÇİN KART LİSTESİ (sm altı - sm:hidden) */}
          <div className="sm:hidden grid grid-cols-1 gap-4 mt-4">
            {maintenances.map((item) => (
              <MaintenanceCard 
                key={item.id} 
                item={item} 
                canEdit={canEdit} 
                canDelete={canDelete} 
                handleEdit={handleEdit} 
                handleDelete={handleDelete} 
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default MaintenanceList;