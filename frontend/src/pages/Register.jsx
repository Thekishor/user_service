import { useForm } from "react-hook-form";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { InputField } from "../components/InputField";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema } from "../schema/registerSchema";
import AuthLayout from "../layouts/AuthLayout";
import { registerUser } from "../services/authService";
import { toast } from "sonner";
import { LoaderCircle } from "lucide-react";
import { handleApiError } from "../utils/handleApiError";
import PhoneInputField from "../components/PhoneInputField";

const Register = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [errorResponse, setErrorResponse] = useState("");
  const navigate = useNavigate();
  const isNavigationDisabled = isLoading;
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID(),
  );

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
    },
  });

  const onSubmit = async (data) => {
    setErrorResponse("");
    setIsLoading(true);

    try {
      const response = await registerUser(data, idempotencyKey);
      toast.success(response.data.message);
      void navigate("/login");
    } catch (error) {
      const errors = handleApiError(error, setError);
      setErrorResponse(errors);

      if (
        error.response &&
        error.response.data?.code !== "REQUEST_IN_PROGRESS"
      ) {
        setIdempotencyKey(crypto.randomUUID());
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold text-center text-slate-800">
        Register
      </h1>

      <p className="mt-1 mb-6 text-center text-sm text-slate-500">
        Create an account to get started
      </p>

      {errorResponse && (
        <div className="mb-5 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-center text-sm text-red-700">
          {errorResponse}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <fieldset
          disabled={isLoading}
          className="space-y-4 disabled:opacity-70"
        >
          <InputField
            label="Full Name"
            name="fullName"
            register={register}
            type="text"
            placeholder="Full name"
            autoComplete="name"
            errors={errors}
          />
          <InputField
            label="Email"
            name="email"
            register={register}
            type="email"
            placeholder="Email address"
            autoComplete="email"
            errors={errors}
          />
          <PhoneInputField
            label="Mobile"
            name="phone"
            control={control}
            errors={errors}
          />
          <InputField
            label="Password"
            name="password"
            register={register}
            type="password"
            placeholder="Password"
            autoComplete="new-password"
            errors={errors}
          />
          <button
            disabled={isLoading}
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 
                       font-semibold text-white transition duration-200 hover:bg-blue-700 
                       disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading ? (
              <LoaderCircle className="h-6 w-6 animate-spin" />
            ) : (
              "Sign Up"
            )}
          </button>
        </fieldset>
      </form>
      <p className="mt-3 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
        Already have an account?
        <Link
          to="/login"
          onClick={(e) => {
            if (isNavigationDisabled) e.preventDefault();
          }}
          className="font-medium text-blue-600 transition hover:text-blue-700"
        >
          Login
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
