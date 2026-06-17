export default function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-primary text-white hover:bg-blue-600',
    secondary: 'bg-secondary text-primary hover:bg-blue-100',
    danger: 'bg-danger text-white hover:bg-red-700',
    success: 'bg-success text-white hover:bg-green-700',
    ghost: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
  };

  return (
    <button className={`clinic-button ${styles[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
