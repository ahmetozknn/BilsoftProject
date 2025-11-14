import React, { useEffect, useState } from "react";
import axios from "axios";
// Gerekli ikonları import ediyoruz
import { PencilIcon, TrashIcon, XMarkIcon } from "@heroicons/react/24/outline";

// 🆕 Mobil cihazlar için özel kart bileşeni
const InsuranceCard = ({ insurance, canEdit, canDelete, handleEdit, handleDelete }) => {
  const isExpired = new Date(insurance.end_date) < new Date();
  const daysLeft = Math.ceil((new Date(insurance.end_date) - new Date()) / (1000 * 60 * 60 * 24));
  
  // Süre durumunu belirleme
  let statusClass = "text-green-600 bg-green-100";
  let statusText = `${daysLeft} gün kaldı`;
  if (isExpired) {
    statusClass = "text-red-600 bg-red-100";
    statusText = "SÜRESİ DOLDU";
  } else if (daysLeft < 30) {
    statusClass = "text-yellow-600 bg-yellow-100";
    statusText = `${daysLeft} gün kaldı (Yaklaşıyor)`;
  }
  
  return (
    <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100 transform hover:shadow-xl transition duration-300">
      <div className="flex justify-between items-start border-b pb-2 mb-2">
        <h3 className="text-lg font-bold text-primary">
          {insurance.vehicle?.plate} - {insurance.insurance_type}
        </h3>
        {/* Responsive Süre Durumu Gösterimi */}
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${statusClass} whitespace-nowrap`}>
          {statusText}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-y-2 text-sm">
        <div className="font-semibold text-gray-700">Marka/Model:</div>
        <div className="text-right text-gray-600">
          {insurance.vehicle?.brand} / {insurance.vehicle?.model}
        </div>
        
        <div className="font-semibold text-gray-700">Başlangıç:</div>
        <div className="text-right text-gray-600">{insurance.start_date}</div>
        
        <div className="font-semibold text-gray-700">Bitiş:</div>
        <div className="text-right text-gray-600">{insurance.end_date}</div>
        
        <div className="font-semibold text-gray-700">Firma Adı:</div>
        <div className="text-right text-gray-600">{insurance.company_name}</div>
        
        <div className="font-semibold text-gray-700 border-t pt-2 mt-2 col-span-2">Maliyet:</div>
        <div className="text-right text-lg font-bold text-accent col-span-2">{insurance.cost} ₺</div>
      </div>
      
      {/* Aksiyon Butonları */}
      {(canEdit || canDelete) && (
        <div className="flex justify-end mt-4 border-t pt-3 space-x-2">
          {canEdit && (
            <button
              onClick={() => handleEdit(insurance)}
              className="text-blue-600 hover:text-blue-800 p-2 rounded-full transition duration-300"
              aria-label="Düzenle"
            >
              <PencilIcon className="h-5 w-5" />
            </button>
          )}
          {canDelete && (
            <button
              onClick={() => handleDelete(insurance.id)}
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


const InsuranceList = ({ user }) => {
  const token = localStorage.getItem("access_token");
  const [insurances, setInsurances] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [showAddInsurance, setShowAddInsurance] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [insurance, setInsurance] = useState({
    vehicle_id: "",
    insurance_type: "",
    start_date: "",
    end_date: "",
    company_name: "",
    cost: "",
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(true);

  // 🔹 Veri çek (Aynı kaldı)
  useEffect(() => {
    if (!user || !token) return;
    const fetchData = async () => {
      try {
        let insUrl = "/api/insurances/";
        if (user.type === "companyUser" && user.branchId) {
          insUrl += `?branch=${user.branchId}`;
        }
        const insRes = await axios.get(insUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setInsurances(insRes.data);

        let vehicleUrl = "/api/vehicles/";
        if (user.type === "companyUser" && user.branchId) {
          vehicleUrl += `?branch=${user.branchId}`;
        }
        const vehRes = await axios.get(vehicleUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setVehicles(vehRes.data);
      } catch (err) {
        console.error("Veri çekilemedi:", err.response?.data || err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, token]);

  // 🔹 Input değişimi (Aynı kaldı)
  const handleInsuranceChange = (e) =>
    setInsurance({ ...insurance, [e.target.name]: e.target.value });

  // 🔹 Yeni sigorta veya düzenleme işlemi (Aynı kaldı)
  const handleInsuranceSubmit = async () => {
    if (!insurance.vehicle_id) {
      setErrorMessage("Araç seçmelisiniz.");
      return;
    }
    setErrorMessage("");

    try {
      if (editMode) {
        await axios.put(`/api/insurances/${selectedId}/`, insurance, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert("Sigorta başarıyla güncellendi!");
      } else {
        await axios.post("/api/insurances/", insurance, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert("Sigorta başarıyla eklendi!");
      }

      setShowAddInsurance(false);
      setEditMode(false);
      setInsurance({
        vehicle_id: "",
        insurance_type: "",
        start_date: "",
        end_date: "",
        company_name: "",
        cost: "",
      });

      const res = await axios.get("/api/insurances/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInsurances(res.data);
    } catch (err) {
      const msg = err.response?.data?.detail || "İşlem başarısız.";
      setErrorMessage(msg);
    }
  };

  // 🔹 Silme işlemi (Aynı kaldı)
  const handleDelete = async (id) => {
    if (!window.confirm("Bu sigortayı silmek istediğine emin misin?")) return;
    try {
      await axios.delete(`/api/insurances/${id}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInsurances(insurances.filter((ins) => ins.id !== id));
    } catch (err) {
      alert("Sigorta silinemedi.");
    }
  };

  // 🔹 Düzenleme moduna geç (Aynı kaldı)
  const handleEdit = (ins) => {
    setInsurance({
      vehicle_id: ins.vehicle?.id || "",
      insurance_type: ins.insurance_type,
      start_date: ins.start_date,
      end_date: ins.end_date,
      company_name: ins.company_name,
      cost: ins.cost,
    });
    setSelectedId(ins.id);
    setEditMode(true);
    setShowAddInsurance(true);
  };
  
  if (loading) return (
    <p className="text-primary font-semibold text-center mt-6 text-lg">
      Yükleniyor...
    </p>
  );

  // 🔹 Rol kontrolü (Aynı kaldı)
  const canAdd = user?.type === "bireysel";
  const canEdit = ["companyUser", "firma"].includes(user?.type);
  const canDelete = ["companyUser", "firma"].includes(user?.type);


  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8">
      {/* 1. BAŞLIK ve BUTON (Responsive Düzenleme) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b pb-4 border-primary/50">
        <h2 className="text-2xl font-extrabold text-primary mb-3 sm:mb-0">
          Sigortalar
        </h2>

        {canAdd && (
          <button
            onClick={() => {
              setShowAddInsurance(true);
              setEditMode(false);
              setInsurance({
                vehicle_id: "",
                insurance_type: "",
                start_date: "",
                end_date: "",
                company_name: "",
                cost: "",
              });
            }}
            // Buton mobil cihazlarda tam genişlikte
            className="w-full sm:w-auto bg-accent text-white px-6 py-2 rounded-xl shadow-lg hover:bg-primary transition duration-300 transform hover:scale-105 text-sm font-medium"
          >
            + Yeni Sigorta Ekle
          </button>
        )}
      </div>

      {/* 2. MODAL FORMU (Responsive Modal) */}
      {showAddInsurance && (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 transform transition-all duration-300 scale-100">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="text-xl font-bold text-primary">
                {editMode ? "Sigorta Düzenle" : "Sigorta Ekle"}
              </h3>
              <button
                onClick={() => setShowAddInsurance(false)}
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
                name="vehicle_id"
                value={insurance.vehicle_id}
                onChange={handleInsuranceChange}
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition"
              >
                <option value="">Araç Seçin</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plate} - {v.brand} {v.model}
                  </option>
                ))}
              </select>
              <input
                name="insurance_type"
                placeholder="Sigorta Türü (Kasko, Trafik vb.)"
                value={insurance.insurance_type}
                onChange={handleInsuranceChange}
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition"
              />
              {/* Tarih Alanları Responsive 2 Sütun */}
              <div className="grid grid-cols-2 gap-4">
                <label className="text-sm text-gray-500">
                  Başlangıç Tarihi
                  <input
                    type="date"
                    name="start_date"
                    value={insurance.start_date}
                    onChange={handleInsuranceChange}
                    className="border p-3 rounded-lg w-full mt-1 focus:ring-primary focus:border-primary transition"
                  />
                </label>
                <label className="text-sm text-gray-500">
                  Bitiş Tarihi
                  <input
                    type="date"
                    name="end_date"
                    value={insurance.end_date}
                    onChange={handleInsuranceChange}
                    className="border p-3 rounded-lg w-full mt-1 focus:ring-primary focus:border-primary transition"
                  />
                </label>
              </div>
              <input
                name="company_name"
                placeholder="Sigorta Firması Adı"
                value={insurance.company_name}
                onChange={handleInsuranceChange}
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition"
              />
              <input
                name="cost"
                type="number"
                placeholder="Maliyet (₺)"
                value={insurance.cost}
                onChange={handleInsuranceChange}
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition"
              />
            </div>
            <button
              onClick={handleInsuranceSubmit}
              className="mt-6 w-full bg-accent text-white font-bold px-4 py-3 rounded-xl shadow-md hover:bg-primary transition duration-300"
            >
              {editMode ? "Sigortayı Güncelle" : "Sigortayı Kaydet"}
            </button>
          </div>
        </div>
      )}

      {/* 3. LİSTE GÖRÜNÜMÜ */}
      {insurances.length === 0 ? (
        <p className="bg-gray-100 p-4 rounded-lg text-gray-600">
          Henüz kayıtlı sigorta bulunmamaktadır.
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
                  <th className="px-4 py-3 w-2/12">Sigorta Türü</th>
                  <th className="px-4 py-3 w-2/12">Başlangıç</th>
                  <th className="px-4 py-3 w-2/12">Bitiş</th>
                  <th className="px-4 py-3 w-2/12">Maliyet</th>
                  {(canEdit || canDelete) && <th className="px-4 py-3 w-1/12 text-right rounded-tr-xl">İşlemler</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {insurances.map((ins, index) => (
                  <tr key={ins.id} className={`transition duration-150 ${index % 2 === 0 ? "bg-gray-50" : "bg-white"} hover:bg-accent hover:bg-opacity-10 text-sm`}>
                    <td className="px-4 py-3 font-semibold text-primary">{ins.vehicle?.plate}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {ins.vehicle?.brand} / {ins.vehicle?.model}
                    </td>
                    <td className="px-4 py-3">{ins.insurance_type}</td>
                    <td className="px-4 py-3">{ins.start_date}</td>
                    <td className="px-4 py-3">{ins.end_date}</td>
                    <td className="px-4 py-3 font-bold text-accent whitespace-nowrap">
                      {ins.cost} ₺
                    </td>
                    {(canEdit || canDelete) && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {canEdit && (
                          <button
                            onClick={() => handleEdit(ins)}
                            className="text-blue-600 hover:text-blue-800 p-1 rounded-full transition duration-300"
                            aria-label="Düzenle"
                          >
                            <PencilIcon className="h-5 w-5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(ins.id)}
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
            {insurances.map((ins) => (
              <InsuranceCard 
                key={ins.id} 
                insurance={ins} 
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

export default InsuranceList;