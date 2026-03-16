import React from 'react'

export default function Button({ 
    children, 
    onClick, 
    type = "button", 
    variant = "primary", 
    className = "", 
    disabled = false,
    ...props 
}) {
    const baseClass = variant === "primary" ? "btn-primary" : "btn-secondary"
    
    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`${baseClass} ${className}`}
            {...props}
        >
            {children}
        </button>
    )
}
