export default function Input({
  label,
  id,
  error,
  className = "",
  ...props
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-text-secondary">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full px-4 py-3 rounded-xl border-2 transition-all duration-200 bg-white text-text-primary placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 ${
          error ? "border-danger" : "border-gray-200 focus:border-primary"
        }`}
        {...props}
      />
      {error && <span className="text-sm text-danger">{error}</span>}
    </div>
  );
}
