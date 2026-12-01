import React from "react";

export default function Brand({ onClick }) {
  const inner = (
    <>
      <span className="brand-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M4 12v0M8 8v8M12 5v14M16 8v8M20 12v0" />
        </svg>
      </span>
      <span className="brand-name">SVARA</span>
    </>
  );
  return onClick ? (
    <button type="button" className="brand brand-btn" onClick={onClick} aria-label="SVARA home">
      {inner}
    </button>
  ) : (
    <span className="brand">{inner}</span>
  );
}
