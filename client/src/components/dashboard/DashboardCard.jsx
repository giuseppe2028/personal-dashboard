import { useNavigate } from "react-router-dom";

export default function DashboardCard({ icon: Icon, title, subtitle, to, color = "bg-primary-light/20" }) {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(to)}
      className={`w-full ${color} rounded-2xl shadow-md p-8 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-200 hover:shadow-xl hover:scale-[1.03] active:scale-[0.98] min-h-[180px]`}
    >
      <div className="w-14 h-14 rounded-full bg-white/60 flex items-center justify-center shadow-sm">
        <Icon className="w-7 h-7 text-text-primary" />
      </div>
      <div className="text-center">
        <h3 className="text-lg font-bold text-text-primary">{title}</h3>
        {subtitle && <p className="text-sm text-text-secondary mt-1">{subtitle}</p>}
      </div>
    </button>
  );
}
