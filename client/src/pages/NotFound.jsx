import { useNavigate } from "react-router-dom";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <h1 className="text-8xl font-bold text-[#D17146]">
        404
      </h1>

      <h2 className="mt-4 text-2xl font-semibold text-gray-800">
        الصفحة غير موجودة
      </h2>

      <p className="mt-3 text-gray-500">
        عذراً، الصفحة التي تبحث عنها غير موجودة أو تم نقلها.
      </p>

      <button
        onClick={() => navigate("/")}
        className="mt-8 rounded-lg bg-[#2E72A8] px-6 py-3 text-white transition hover:opacity-90"
      >
        العودة إلى الصفحة الرئيسية
      </button>
    </div>
  );
}