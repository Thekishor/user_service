import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { verifyEmail } from "../services/authService";
import AuthLayout from "../layouts/AuthLayout";
import { Check, X, LoaderCircle } from "lucide-react";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("");

  const token = searchParams.get("token");

  useEffect(() => {
    const verify = async () => {
      if (!token) {
        setStatus("error");
        setMessage("Invalid verification link.");
        return;
      }

      try {
        const response = await verifyEmail(token);

        setStatus("success");
        setMessage(response.data.message);
      } catch (error) {
        setStatus("error");

        if (error.response) {
          setMessage(
            error.response.data?.message || "Email verification failed.",
          );
        } else {
          setMessage("Something went wrong. Please try again.");
        }
      }
    };

    void verify();
  }, [token]);

  return (
    <AuthLayout>
      <div className="py-6 text-center">
        {/* verifying email */}
        {status === "verifying" && (
          <div className="animate-in fade-in duration-500">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-blue-50 to-indigo-100 shadow-sm">
              <LoaderCircle className="h-9 w-9 animate-spin text-blue-600" />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-800">
              Verifying your email
            </h1>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
              We're confirming your email address. This will only take a moment.
            </p>

            <div className="mx-auto mt-5 flex items-center justify-center gap-2">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-500" />
              <span className="text-xs font-medium text-blue-600">
                Please wait...
              </span>
            </div>
          </div>
        )}

        {/* verifying success */}
        {status === "success" && (
          <>
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
              <Check size={32} strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">
              Email Verified!
            </h1>
            <p className="mt-2 text-sm text-slate-500">{message}</p>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="mt-6 w-full rounded-lg bg-blue-600 py-3 font-semibold text-white shadow-sm transition duration-200 hover:bg-blue-700 hover:shadow-md active:scale-[0.99]"
            >
              Go to Login
            </button>
          </>
        )}

        {/* verifying error */}
        {status === "error" && (
          <>
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-3xl text-red-600">
              <X size={32} strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">
              Verification Failed
            </h1>
            <p className="mt-2 text-sm text-slate-500">{message}</p>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="mt-6 w-full rounded-lg bg-blue-600 py-3 font-semibold text-white shadow-sm transition duration-200 hover:bg-blue-700 hover:shadow-md active:scale-[0.99]"
            >
              Back to Login
            </button>
          </>
        )}
      </div>
    </AuthLayout>
  );
};

export default VerifyEmail;
