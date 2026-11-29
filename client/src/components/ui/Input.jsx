export function Input({
  label,
  id,
  error,
  hint,
  className = '',
  required = false,
  ...props
}) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={inputId} className="block text-xs font-medium text-slate-700">
          {label}
          {required ? <span className="ml-0.5 text-red-500">*</span> : null}
        </label>
      ) : null}
      <input
        id={inputId}
        required={required}
        className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors ${
          error ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-indigo-500'
        } ${className}`}
        {...props}
      />
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {!error && hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function Select({ label, id, error, hint, children, className = '', ...props }) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={selectId} className="block text-xs font-medium text-slate-700">
          {label}
        </label>
      ) : null}
      <select
        id={selectId}
        className={`block w-full truncate rounded-lg border bg-white py-2 pl-3 pr-8 text-sm text-slate-900 transition-colors ${
          error ? 'border-red-300' : 'border-slate-200 focus:border-indigo-500'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {!error && hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function Textarea({ label, id, error, hint, className = '', rows = 3, ...props }) {
  const areaId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-1.5">
      {label ? (
        <label htmlFor={areaId} className="block text-xs font-medium text-slate-700">
          {label}
        </label>
      ) : null}
      <textarea
        id={areaId}
        rows={rows}
        className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition-colors ${
          error ? 'border-red-300' : 'border-slate-200 focus:border-indigo-500'
        } ${className}`}
        {...props}
      />
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {!error && hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}
