import type { RouteOption } from "../lib/routeOptions";

interface OptionSelectorProps {
  label: string;
  options: RouteOption[];
  selected: string | null;
  onChange: (value: string | null) => void;
}

// 任意条件の選択ボタン群。選択中のボタンをもう一度押すと選択を解除する
export default function OptionSelector({ label, options, selected, onChange }: OptionSelectorProps) {
  return (
    <div>
      <label className="block text-base font-medium text-slate-700 dark:text-slate-200 mb-3">
        {label}
      </label>
      <div className="flex flex-wrap gap-3">
        {options.map((option) => (
          <button
            key={option.value}
            onClick={() => onChange(selected === option.value ? null : option.value)}
            className={`px-5 py-2.5 rounded-full font-medium transition-all duration-200 ${
              selected === option.value
                ? "bg-green-600 text-white shadow-md"
                : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
