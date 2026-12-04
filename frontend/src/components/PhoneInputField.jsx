import { Controller } from "react-hook-form";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";

const PhoneInputField = ({ label, name, control, errors }) => {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>

      <Controller
        name={name}
        control={control}
        render={({ field }) => (
          <PhoneInput
            international
            defaultCountry="NP"
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder="Enter phone number"
            className="flex w-full items-center gap-2 rounded-lg border border-slate-300 px-3 py-3 transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100"
            numberInputProps={{
              placeholder: "Enter phone number",
              className:
                "!w-full !min-w-0 !flex-1 !border-0 !bg-transparent !p-0 !text-sm !text-slate-800 !shadow-none !outline-none focus:!ring-0",
            }}
          />
        )}
      />

      {errors[name] && (
        <p className="mt-1 text-sm text-red-500">{errors[name].message}</p>
      )}
    </div>
  );
};

export default PhoneInputField;
