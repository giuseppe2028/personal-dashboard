const variants = {
  primary: "bg-primary text-white hover:bg-primary-dark",
  secondary: "bg-white text-primary border-2 border-primary hover:bg-primary-light hover:text-white",
  danger: "bg-danger text-white hover:bg-red-600",
  accent: "bg-accent text-white hover:bg-amber-600",
  ghost: "bg-transparent text-text-secondary hover:bg-gray-100",
};

const sizes = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-5 py-2.5 text-base",
  lg: "px-7 py-3.5 text-lg",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
  ...props
}) {
  return (
    <button
      className={`rounded-xl font-semibold transition-all duration-200 inline-flex items-center justify-center gap-2 ${variants[variant]} ${sizes[size]} ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
