import { useState } from "react";
import {
  LockKeyhole,
  LogIn,
  User,
  Plane,
  ShieldCheck,
  Sparkles,
  Loader2,
  ArrowLeft,
} from "lucide-react";

import api from "../api";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();

    setErrors({});
    setServerError("");

    const newErrors = {};

    if (!username.trim()) {
      newErrors.username = "اسم المستخدم مطلوب";
    }

    if (!password) {
      newErrors.password = "كلمة المرور مطلوبة";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setLoading(true);

      const res = await api.post("/auth/login", {
        username: username.trim(),
        password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));

      window.location = "/dashboard";
    } catch (error) {
      if (error?.response?.status === 401 || error?.response?.status === 403) {
        setServerError("اسم المستخدم أو كلمة المرور غير صحيحة");
      } else {
        setServerError(
          error?.response?.data?.message ||
            "حدث خطأ أثناء تسجيل الدخول، يرجى المحاولة مرة أخرى",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-2xl shadow-slate-300/30">
        <div className="grid min-h-[650px] lg:grid-cols-2">
          {/* ================================================= */}
          {/* RIGHT — WELCOME / BRAND */}
          {/* ================================================= */}

          <div className="relative hidden overflow-hidden bg-[#2e72a8] lg:flex">
            {/* Decorative circles */}
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5" />
            <div className="absolute -left-32 bottom-[-100px] h-96 w-96 rounded-full bg-[#d17146]/20" />
            <div className="absolute right-1/3 top-1/2 h-32 w-32 rounded-full bg-white/5" />

            {/* Content */}
            <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-16">
              {/* Brand */}
              <div>
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#2e72a8] shadow-xl">
                    <Plane size={28} strokeWidth={2.2} />
                  </div>

                  <div>
                    <h1 className="text-2xl font-black tracking-tight text-white">
                      Takotours
                    </h1>

                    <p className="mt-0.5 text-sm text-white/70">
                      وكالة الأسفار والسياحة
                    </p>
                  </div>
                </div>
              </div>

              {/* Main Welcome */}
              <div className="max-w-lg">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-white/90 backdrop-blur-sm">
                  <Sparkles size={16} />
                  <span>مرحباً بك مجدداً</span>
                </div>

                <h2 className="text-4xl font-black leading-[1.25] text-white xl:text-5xl">
                  كل رحلاتك،
                  <br />
                  <span className="text-[#f2a77e]">في مكان واحد.</span>
                </h2>

                <p className="mt-6 max-w-md text-base leading-8 text-white/75">
                  أهلاً بك في نظام إدارة Takotours. قم بتسجيل الدخول للوصول إلى
                  رحلاتك وحجوزاتك وعملائك وإدارة عمليات الوكالة بسهولة.
                </p>

                {/* Features */}
                <div className="mt-8 space-y-4">
                  <div className="flex items-center gap-3 text-white/90">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                      <ShieldCheck size={19} />
                    </div>

                    <span className="text-sm">
                      نظام آمن لإدارة بيانات الوكالة
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-white/90">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                      <Plane size={19} />
                    </div>

                    <span className="text-sm">
                      إدارة الرحلات والحجوزات بسهولة
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-white/90">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                      <Sparkles size={19} />
                    </div>

                    <span className="text-sm">
                      تجربة بسيطة وسريعة لفريق العمل
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* ================================================= */}
          {/* LEFT — LOGIN FORM */}
          {/* ================================================= */}

          <div className="flex items-center justify-center bg-white p-7 sm:p-10 lg:p-12 xl:p-16">
            <div className="w-full max-w-md">
              {/* Mobile Logo */}
              <div className="mb-8 flex items-center gap-3 lg:hidden">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2e72a8] text-white">
                  <Plane size={22} />
                </div>

                <div>
                  <h1 className="font-black text-slate-900">Takotours</h1>

                  <p className="text-xs text-slate-400">
                    وكالة الأسفار والسياحة
                  </p>
                </div>
              </div>

              {/* Header */}
              <div className="mb-8">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#2e72a8]/10 text-[#2e72a8]">
                  <LogIn size={24} />
                </div>

                <h2 className="text-3xl font-black text-slate-900">
                  تسجيل الدخول
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  أدخل بيانات حسابك للمتابعة إلى لوحة التحكم
                </p>
              </div>

              {/* Server Error */}
              {serverError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100 font-bold">
                    !
                  </div>

                  <span>{serverError}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={submit} noValidate className="space-y-5">
                {/* Username */}
                <div>
                  <label
                    htmlFor="username"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    اسم المستخدم
                  </label>

                  <div className="relative">
                    <User
                      size={19}
                      className={`absolute right-4 top-1/2 -translate-y-1/2 ${
                        errors.username ? "text-red-400" : "text-slate-400"
                      }`}
                    />

                    <input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);

                        if (errors.username) {
                          setErrors((prev) => ({
                            ...prev,
                            username: "",
                          }));
                        }

                        if (serverError) {
                          setServerError("");
                        }
                      }}
                      placeholder="أدخل اسم المستخدم"
                      autoComplete="username"
                      disabled={loading}
                      className={`w-full rounded-xl border bg-white py-3.5 pr-11 pl-4 text-right text-slate-900 outline-none transition placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50 ${
                        errors.username
                          ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10"
                          : "border-slate-300 hover:border-slate-400 focus:border-[#2e72a8] focus:ring-4 focus:ring-[#2e72a8]/10"
                      }`}
                    />
                  </div>

                  {errors.username && (
                    <p className="mt-2 text-xs font-semibold text-red-600">
                      {errors.username}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    كلمة المرور
                  </label>

                  <div className="relative">
                    <LockKeyhole
                      size={19}
                      className={`absolute right-4 top-1/2 -translate-y-1/2 ${
                        errors.password ? "text-red-400" : "text-slate-400"
                      }`}
                    />

                    <input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);

                        if (errors.password) {
                          setErrors((prev) => ({
                            ...prev,
                            password: "",
                          }));
                        }

                        if (serverError) {
                          setServerError("");
                        }
                      }}
                      placeholder="أدخل كلمة المرور"
                      autoComplete="current-password"
                      disabled={loading}
                      className={`w-full rounded-xl border bg-white py-3.5 pr-11 pl-4 text-right text-slate-900 outline-none transition placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50 ${
                        errors.password
                          ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10"
                          : "border-slate-300 hover:border-slate-400 focus:border-[#2e72a8] focus:ring-4 focus:ring-[#2e72a8]/10"
                      }`}
                    />
                  </div>

                  {errors.password && (
                    <p className="mt-2 text-xs font-semibold text-red-600">
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Login Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#2e72a8] px-4 py-3.5 font-bold text-white shadow-lg shadow-[#2e72a8]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#286695] hover:shadow-xl active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {loading ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />

                      <span>جارٍ تسجيل الدخول...</span>
                    </>
                  ) : (
                    <>
                      <span>تسجيل الدخول</span>

                      <ArrowLeft
                        size={19}
                        className="transition-transform duration-200 group-hover:-translate-x-1"
                      />
                    </>
                  )}
                </button>
              </form>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
