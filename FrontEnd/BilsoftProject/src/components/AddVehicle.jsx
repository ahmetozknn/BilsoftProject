import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const AddVehicle = ({ user }) => {
  const navigate = useNavigate();
  const token = localStorage.getItem("access_token");

  const [branches, setBranches] = useState([]);
  const [formData, setFormData] = useState({
    plate: "",
    brand: "",
    model: "",
    year: "",
    current_km: "",
    fuel_type: "",
    branch: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // 🔹 Şubeleri getir (sadece kullanıcının bağlı olduğu firmanın)
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        // user?.companyId yerine user?.company kullanıldı (API'ye uygun)
        if (user?.company) { 
          const res = await axios.get(`/api/branches/?company=${user.company}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          // user.type "companyUser" ise, sadece kendi şubesini seçebilir
          if (user.type === "companyUser" && user.branchId) {
            const filteredBranches = res.data.filter(b => b.id === user.branchId);
            setBranches(filteredBranches);
            setFormData(prev => ({ ...prev, branch: user.branchId }));
          } else {
            setBranches(res.data);
          }
        }
      } catch (err) {
        console.error("Şubeler alınamadı:", err.response?.data || err.message);
      }
    };
    if (user && token) fetchBranches();
  }, [user, token]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const dataToSend = {
        ...formData,
        added_by_user: user.id,
        // branch alanı boşsa göndermeyi önle, backend'in ihtiyacına göre ayarla
        branch: formData.branch || null, 
      };

      const res = await axios.post("/api/vehicles/", dataToSend, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 201 || res.status === 200) {
        setSuccess("Araç başarıyla eklendi!");
        setTimeout(() => navigate("/vehicles"), 1200);
      }
    } catch (err) {
      console.error("Araç ekleme hatası:", err.response?.data || err.message);
      setError(err.response?.data?.plate?.[0] || "Araç eklenemedi. Lütfen bilgileri kontrol edin.");
    } finally {
      setLoading(false);
    }
  };

  // Firmalar ve CompanyUser'lar araç ekleyebildiği için bu kontrolü kaldırmalı veya değiştirmeliyiz.
  // Ancak orijinal kodunuzda "firma" ekleyemez dediği için bu kısmı bıraktım.
  // Bireysel kullanıcılar (user.type=null/undefined) ve companyUser'lar ekleyebilsin varsayıyorum.
  if (user?.type === "firma") {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
        <p className="text-gray-700 text-lg font-bold bg-white p-6 rounded-xl shadow-lg border border-red-200">
          🚫 Firmalar, araç ekleme yetkisini personellerine (CompanyUser) devretmiştir.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 flex justify-center items-center min-h-screen bg-gray-50">
      <form
        onSubmit={handleSubmit}
        // Mobil cihazlarda tam ekran, büyüklerde max-w-xl olsun
        className="bg-white p-6 md:p-8 rounded-2xl shadow-2xl w-full max-w-xl border-t-4 border-primary/80 transition duration-500"
      >
        <h2 className="text-3xl font-extrabold text-center text-primary mb-8">
          Yeni Araç Ekle
        </h2>

        {error && (
          <p className="text-red-700 text-center bg-red-100 border border-red-400 py-3 rounded-lg mb-4 text-sm font-medium">
            {error}
          </p>
        )}
        {success && (
          <p className="text-green-700 text-center bg-green-100 border border-green-400 py-3 rounded-lg mb-4 text-sm font-medium">
            {success}
          </p>
        )}

        {/* 2 Sütunlu Grid Yapısı - Mobilde Tek Sütun */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {/* PLAKA */}
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Plaka</label>
            <input
              type="text"
              name="plate"
              value={formData.plate}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-primary focus:border-primary transition duration-300"
              required
              placeholder="34 ABC 123"
            />
          </div>

          {/* MARKA */}
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Marka</label>
            <input
              type="text"
              name="brand"
              value={formData.brand}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-primary focus:border-primary transition duration-300"
              required
              placeholder="Fiat, BMW vb."
            />
          </div>

          {/* MODEL */}
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Model</label>
            <input
              type="text"
              name="model"
              value={formData.model}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-primary focus:border-primary transition duration-300"
              required
              placeholder="Egea, 320d vb."
            />
          </div>

          {/* YIL */}
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Üretim Yılı</label>
            <input
              type="number"
              name="year"
              value={formData.year}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-primary focus:border-primary transition duration-300"
              required
              placeholder="2020"
            />
          </div>

          {/* KM */}
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Güncel KM</label>
            <input
              type="number"
              name="current_km"
              value={formData.current_km}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-primary focus:border-primary transition duration-300"
              required
              placeholder="Örn: 50000"
            />
          </div>

          {/* YAKIT TİPİ */}
          <div className="col-span-1">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Yakıt Tipi</label>
            <select
              name="fuel_type"
              value={formData.fuel_type}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-primary focus:border-primary transition duration-300 appearance-none"
              required
            >
              <option value="" disabled>Seçiniz</option>
              <option value="Benzin">Benzin</option>
              <option value="Dizel">Dizel</option>
              <option value="Elektrik">Elektrik</option>
              <option value="Hibrit">Hibrit</option>
            </select>
          </div>

          {/* ŞUBE SEÇİMİ (Tüm genişliği kaplar) */}
          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Şube</label>
            <select
              name="branch"
              value={formData.branch}
              onChange={handleChange}
              // Eğer şube sayısı 1 ise (CompanyUser durumunda) disable edelim
              disabled={user?.type === "companyUser" && branches.length === 1} 
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-primary focus:border-primary transition duration-300 appearance-none"
              required
            >
              <option value="" disabled>Şube Seçiniz</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full bg-primary text-white py-3 rounded-xl shadow-lg hover:bg-accent hover:shadow-xl transition duration-300 font-bold text-lg"
        >
          {loading ? "Kaydediliyor..." : "Aracı Kaydet"}
        </button>
      </form>
    </div>
  );
};

export default AddVehicle;