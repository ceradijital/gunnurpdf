import React, { useState, useEffect } from 'react'
import { formatCurrency, parseCurrency } from '../utils/formatters'

interface CurrencyInputProps {
  value: number
  onChange: (value: number) => void
  placeholder?: string
  required?: boolean
  min?: number
  max?: number
  disabled?: boolean
  className?: string
}

export default function CurrencyInput({
  value,
  onChange,
  placeholder = "0,00",
  required = false,
  min = 0,
  max,
  disabled = false,
  className = ""
}: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = useState('')
  const [isFocused, setIsFocused] = useState(false)

  useEffect(() => {
    if (!isFocused) {
      setDisplayValue(value > 0 ? formatCurrency(value) : '')
    }
  }, [value, isFocused])

  const handleFocus = () => {
    setIsFocused(true)
    setDisplayValue(value > 0 ? value.toFixed(2).replace('.', ',') : '')
  }

  const handleBlur = () => {
    setIsFocused(false)
    const numericValue = parseCurrency(displayValue)
    
    if (min !== undefined && numericValue < min) {
      onChange(min)
    } else if (max !== undefined && numericValue > max) {
      onChange(max)
    } else {
      onChange(numericValue)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value
    
    if (isFocused) {
      // Sadece sayı, virgül ve nokta karakterlerine izin ver
      const cleanValue = inputValue.replace(/[^\d,.-]/g, '')
      setDisplayValue(cleanValue)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Enter tuşuna basıldığında blur et
    if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur()
    }
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={displayValue}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className={`w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${className}`}
      />
      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm pointer-events-none">
        ₺
      </div>
    </div>
  )
}