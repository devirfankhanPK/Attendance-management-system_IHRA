"use client";

import { useEffect } from "react";
import { ToastContainer, toast } from "react-toastify";

const OPTIONS = {
  position: "top-right",
  autoClose: 3500,
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
  theme: "colored",
} as const;

export function notifySuccess(message: string) {
  toast.success(message, OPTIONS);
}

export function notifyError(message: string) {
  toast.error(message, OPTIONS);
}

const FLASH_KEY = "ihra-toast";

export function queueToast(
  message: string,
  kind: "success" | "error" = "success",
) {
  try {
    sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message, kind }));
  } catch {
  }
}

export default function Toaster() {
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(FLASH_KEY);
      if (!raw) return;
      sessionStorage.removeItem(FLASH_KEY);
      const { message, kind } = JSON.parse(raw) as {
        message: string;
        kind: "success" | "error";
      };
      if (kind === "error") notifyError(message);
      else notifySuccess(message);
    } catch {
    }
  }, []);

  return <ToastContainer {...OPTIONS} />;
}
