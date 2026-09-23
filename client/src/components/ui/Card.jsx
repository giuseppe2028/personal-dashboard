export default function Card({ children, className = "", onClick, hover = false }) {
  return (
    <div
      className={`bg-surface-card rounded-2xl shadow-md p-5 ${
        hover ? "cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-[1.02]" : ""
      } ${onClick ? "cursor-pointer" : ""} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
