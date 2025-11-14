import React, { useEffect, useState } from "react";
import axios from "axios";
// Gerekli ikonları import ediyoruz
import { PencilIcon, TrashIcon, XMarkIcon } from "@heroicons/react/24/outline";

// 🆕 Mobil cihazlar için özel kart bileşeni
const InspectionCard = ({ inspection, canEdit, canDelete, handleEdit, handleDelete }) => {
  const nextDate = new Date(inspection.next_inspection_date);
  const today = new Date();
  const isOverdue = inspection.next_inspection_date && nextDate < today;

  // Sonuç ve Süre Durumu için Tailwind sınıfları
  let resultClass = "text-gray-600 bg-gray-100";
  if (inspection.result === "Geçti") {
    resultClass = "text-green-600 bg-green-100";
  } else if (inspection.result === "Kaldı") {
    resultClass = "text-red-600 bg-red-100";
  }

  let nextInspectionStatus = "";
  let nextInspectionClass = "text-gray-600";
  if (inspection.next_inspection_date) {
      nextInspectionStatus = inspection.next_inspection_date;
      if (isOverdue) {
          nextInspectionClass = "text-red-600 font-bold"; // Gecikmişse kırmızı ve kalın
      }
  } else {
      nextInspectionStatus = "-";
  }

  return (
    <div className="bg-white p-4 rounded-xl shadow-lg border border-gray-100 transform hover:shadow-xl transition duration-300">
      <div className="flex justify-between items-start border-b pb-2 mb-3">
        <h3 className="text-lg font-bold text-primary">
          {inspection.vehicle?.plate}
        </h3>
        {/* Muayene Sonucu */}
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${resultClass} whitespace-nowrap`}>
          {inspection.result || "Bekleniyor"}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-y-2 text-sm">
        <div className="font-semibold text-gray-700">Marka/Model:</div>
        <div className="text-right text-gray-600">
          {inspection.vehicle?.brand} / {inspection.vehicle?.model}
        </div>
        
        <div className="font-semibold text-gray-700">Muayene Tarihi:</div>
        <div className="text-right text-gray-600">{inspection.inspection_date}</div>
        
        <div className="font-semibold text-gray-700">Sonraki Muayene:</div>
        <div className={`text-right ${nextInspectionClass}`}>
            {nextInspectionStatus}
        </div>
        
        <div className="font-semibold text-gray-700 border-t pt-2 mt-2 col-span-2">Notlar:</div>
        <div className="text-gray-600 col-span-2 text-sm break-words">
            {inspection.notes || "-"}
        </div>
      </div>
      
      {/* Aksiyon Butonları */}
      {(canEdit || canDelete) && (
        <div className="flex justify-end mt-4 border-t pt-3 space-x-2">
          {canEdit && (
            <button
              onClick={() => handleEdit(inspection)}
              className="text-blue-600 hover:text-blue-800 p-2 rounded-full transition duration-300"
              aria-label="Düzenle"
            >
              <PencilIcon className="h-5 w-5" />
            </button>
          )}
          {canDelete && (
            <button
              onClick={() => handleDelete(inspection.id)}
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


const InspectionList = ({ user }) => {
  const token = localStorage.getItem("access_token");
  const [inspections, setInspections] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [inspection, setInspection] = useState({
    vehicle: "",
    inspection_date: "",
    next_inspection_date: "",
    result: "",
    notes: "",
  });
  const [errorMessage, setErrorMessage] = useState("");

  // Veri çekme (Aynı kaldı)
  useEffect(() => {
    if (!user || !token) return;
    const fetchData = async () => {
      try {
        const insRes = await axios.get("http://127.0.0.1:8000/api/inspections/", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setInspections(insRes.data);

        const vehRes = await axios.get("http://127.0.0.1:8000/api/vehicles/", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setVehicles(vehRes.data);
      } catch (err) {
        console.error("Veri alınamadı:", err.response?.data || err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, token]);

  const handleChange = (e) =>
    setInspection({ ...inspection, [e.target.name]: e.target.value });

  const handleSubmit = async () => {
    if (!inspection.vehicle) {
      setErrorMessage("Araç seçmelisiniz.");
      return;
    }

    setErrorMessage("");
    try {
      const payload = {
        vehicle_id: inspection.vehicle,
        inspection_date: inspection.inspection_date,
        next_inspection_date: inspection.next_inspection_date,
        result: inspection.result,
        notes: inspection.notes,
      };

      if (editMode) {
        await axios.put(
          `http://127.0.0.1:8000/api/inspections/${selectedId}/`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert("Muayene başarıyla güncellendi!");
      } else {
        await axios.post(`http://127.0.0.1:8000/api/inspections/`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert("Muayene başarıyla eklendi!");
      }

      setShowModal(false);
      setEditMode(false);
      setInspection({
        vehicle: "",
        inspection_date: "",
        next_inspection_date: "",
        result: "",
        notes: "",
      });

      const res = await axios.get(`http://127.0.0.1:8000/api/inspections/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInspections(res.data);
    } catch (err) {
      console.error(err.response?.data || err.message);
      setErrorMessage("İşlem başarısız, lütfen bilgileri kontrol edin.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bu muayeneyi silmek istediğine emin misin?")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/api/inspections/${id}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInspections(inspections.filter((x) => x.id !== id));
    } catch (err) {
      alert("Silme işlemi başarısız.");
    }
  };

  const handleEdit = (insp) => {
    setInspection({
      vehicle: insp.vehicle?.id || "",
      inspection_date: insp.inspection_date,
      next_inspection_date: insp.next_inspection_date,
      result: insp.result,
      notes: insp.notes,
    });
    setSelectedId(insp.id);
    setEditMode(true);
    setShowModal(true);
  };

  if (loading) return (
    <p className="text-primary font-semibold text-center mt-6 text-lg">
      Yükleniyor...
    </p>
  );

  const userType = user?.type?.toLowerCase();
  const canAdd = userType === "bireysel";
  const canEdit = ["companyuser", "firma", "staff"].includes(userType);
  const canDelete = ["companyuser", "firma", "staff"].includes(userType);

  return (
    <div className="container mx-auto p-4 md:p-6 lg:p-8">
      
      {/* 1. BAŞLIK ve BUTON (Responsive Düzenleme) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b pb-4 border-primary/50">
        <h2 className="text-2xl font-extrabold text-primary mb-3 sm:mb-0">
          Muayeneler
        </h2>

        {canAdd && (
          <button
            onClick={() => {
              setShowModal(true);
              setEditMode(false);
              setInspection({
                vehicle: "",
                inspection_date: "",
                next_inspection_date: "",
                result: "",
                notes: "",
              });
            }}
            // Buton mobil cihazlarda tam genişlikte
            className="w-full sm:w-auto bg-accent text-white px-6 py-2 rounded-xl shadow-lg hover:bg-primary transition duration-300 transform hover:scale-105 text-sm font-medium"
          >
            + Yeni Muayene Ekle
          </button>
        )}
      </div>

      {/* 2. MODAL FORMU (Responsive Modal) */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 transform transition-all duration-300 scale-100">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h3 className="text-xl font-bold text-primary">
                {editMode ? "Muayene Düzenle" : "Muayene Ekle"}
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
                value={inspection.vehicle}
                onChange={handleChange}
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition"
              >
                <option value="">Araç Seçin</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plate} - {v.brand} {v.model}
                  </option>
                ))}
              </select>

              {/* Tarih Alanları Responsive 2 Sütun */}
              <div className="grid grid-cols-2 gap-4">
                <label className="text-sm text-gray-500">
                    Muayene Tarihi
                    <input
                        type="date"
                        name="inspection_date"
                        value={inspection.inspection_date}
                        onChange={handleChange}
                        className="border p-3 rounded-lg w-full mt-1 focus:ring-primary focus:border-primary transition"
                    />
                </label>
                <label className="text-sm text-gray-500">
                    Sonraki Muayene Tarihi
                    <input
                        type="date"
                        name="next_inspection_date"
                        value={inspection.next_inspection_date}
                        onChange={handleChange}
                        className="border p-3 rounded-lg w-full mt-1 focus:ring-primary focus:border-primary transition"
                    />
                </label>
              </div>

              <select
                name="result"
                value={inspection.result}
                onChange={handleChange}
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition"
              >
                <option value="">Sonuç Seç</option>
                <option value="Geçti">Geçti</option>
                <option value="Kaldı">Kaldı</option>
              </select>

              <textarea
                name="notes"
                placeholder="Notlar"
                value={inspection.notes}
                onChange={handleChange}
                rows="3"
                className="border p-3 rounded-lg focus:ring-primary focus:border-primary transition"
              />
            </div>

            <button
              onClick={handleSubmit}
              className="mt-6 w-full bg-accent text-white font-bold px-4 py-3 rounded-xl shadow-md hover:bg-primary transition duration-300"
            >
              {editMode ? "Muayeneyi Güncelle" : "Muayeneyi Kaydet"}
            </button>
          </div>
        </div>
      )}

      {/* 3. LİSTE GÖRÜNÜMÜ */}
      {inspections.length === 0 ? (
        <p className="bg-gray-100 p-4 rounded-lg text-gray-600">
          Henüz kayıtlı muayene bulunmamaktadır.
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
                  <th className="px-4 py-3 w-2/12">Muayene Tarihi</th>
                  <th className="px-4 py-3 w-2/12">Sonraki Muayene</th>
                  <th className="px-4 py-3 w-1/12">Sonuç</th>
                  <th className="px-4 py-3 w-3/12">Notlar</th>
                  {(canEdit || canDelete) && <th className="px-4 py-3 w-1/12 text-right rounded-tr-xl">İşlemler</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inspections.map((insp, index) => (
                  <tr key={insp.id} className={`transition duration-150 ${index % 2 === 0 ? "bg-gray-50" : "bg-white"} hover:bg-accent hover:bg-opacity-10 text-sm`}>
                    <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap">{insp.vehicle?.plate}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {insp.vehicle?.brand} / {insp.vehicle?.model}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{insp.inspection_date}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{insp.next_inspection_date || "-"}</td>
                    <td className="px-4 py-3 font-bold">
                        <span className={`px-2 py-1 rounded-full text-xs ${insp.result === "Geçti" ? "bg-green-100 text-green-700" : insp.result === "Kaldı" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"}`}>
                            {insp.result || "-"}
                        </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate">{insp.notes || "-"}</td>
                    {(canEdit || canDelete) && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {canEdit && (
                          <button
                            onClick={() => handleEdit(insp)}
                            className="text-blue-600 hover:text-blue-800 p-1 rounded-full transition duration-300"
                            aria-label="Düzenle"
                          >
                            <PencilIcon className="h-5 w-5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(insp.id)}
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
            {inspections.map((insp) => (
              <InspectionCard 
                key={insp.id} 
                inspection={insp} 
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

export default InspectionList;