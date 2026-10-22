import Swal from "sweetalert2";

// =====================================================
// SUCCESS TOAST
// =====================================================

export const swalSuccess = (title = "تمت العملية بنجاح") => {
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title,
    showConfirmButton: false,
    timer: 1000,
    timerProgressBar: true,

    showClass: {
      popup: "",
    },
    hideClass: {
      popup: "",
    },
  });
};

// =====================================================
// ERROR
// =====================================================

export const swalError = (
  title = "حدث خطأ",
  text = ""
) => {
  return Swal.fire({
    icon: "error",
    title,
    text,
    confirmButtonText: "حسناً",

    showClass: {
      popup: "",
    },
    hideClass: {
      popup: "",
    },
  });
};

// =====================================================
// WARNING
// =====================================================

export const swalWarning = (
  title = "تنبيه",
  text = ""
) => {
  return Swal.fire({
    icon: "warning",
    title,
    text,
    confirmButtonText: "حسناً",

    showClass: {
      popup: "",
    },
    hideClass: {
      popup: "",
    },
  });
};

// =====================================================
// INFO
// =====================================================

export const swalInfo = (
  title = "معلومة",
  text = ""
) => {
  return Swal.fire({
    icon: "info",
    title,
    text,
    confirmButtonText: "حسناً",

    showClass: {
      popup: "",
    },
    hideClass: {
      popup: "",
    },
  });
};

// =====================================================
// CONFIRMATION
// =====================================================

export const swalConfirm = (
  title = "هل أنت متأكد؟",
  text = ""
) => {
  return Swal.fire({
    icon: "warning",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: "نعم",
    cancelButtonText: "إلغاء",
    reverseButtons: true,

    showClass: {
      popup: "",
    },
    hideClass: {
      popup: "",
    },
  });
};