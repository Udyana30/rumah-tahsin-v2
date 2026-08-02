import * as React from "react"
import { cn } from "@/lib/utils"
import { Search, X, Eye, EyeOff, ChevronUp, ChevronDown } from "lucide-react"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, leftIcon, rightIcon, ...props }, ref) => {
    const [showPassword, setShowPassword] = React.useState(false)
    const isPassword = type === "password"
    const actualType = isPassword ? (showPassword ? "text" : "password") : type

    const hasLeftIcon = !!leftIcon
    const hasRightIcon = !!rightIcon || isPassword

    return (
      <div className="relative flex w-full items-center">
        <input
          type={actualType}
          className={cn(
            "peer flex h-11 w-full rounded-lg border border-border bg-input py-2 text-base text-input-foreground shadow-inset placeholder:text-muted-foreground transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
            hasLeftIcon ? "pl-10" : "px-4",
            hasRightIcon ? "pr-10" : "pr-4",
            className
          )}
          ref={ref}
          {...props}
        />
        {leftIcon && (
          <div className="absolute left-3.5 top-0 bottom-0 flex items-center justify-center text-muted-foreground pointer-events-none select-none z-10 peer-focus:text-primary transition-colors duration-200">
            {leftIcon}
          </div>
        )}
        {rightIcon ? (
          <div className="absolute right-3.5 top-0 bottom-0 flex items-center justify-center text-muted-foreground z-10 peer-focus:text-primary transition-colors duration-200">
            {rightIcon}
          </div>
        ) : isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-0 bottom-0 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors focus:outline-none active:scale-95 z-10 cursor-pointer peer-focus:text-primary"
            title={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
          >
            {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
          </button>
        ) : null}
      </div>
    )
  }
)
Input.displayName = "Input"

export interface SearchInputProps extends Omit<InputProps, 'leftIcon' | 'rightIcon'> {
  onClear?: () => void
  onSearch?: (value: string) => void
  onValueChange?: (value: string) => void
  containerClassName?: string
}

const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, containerClassName, value, onChange, onClear, onSearch, onValueChange, placeholder = "Cari...", ...props }, ref) => {
    const [localValue, setLocalValue] = React.useState("")
    const isControlled = value !== undefined
    const currentValue = isControlled ? (value as string) : localValue

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) {
        setLocalValue(e.target.value)
      }
      if (onChange) {
        onChange(e)
      }
      if (onValueChange) {
        onValueChange(e.target.value)
      }
    }

    const handleClear = () => {
      if (!isControlled) {
        setLocalValue("")
      }
      if (onValueChange) {
        onValueChange("")
      }
      if (onClear) {
        onClear()
      }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && onSearch) {
        onSearch(currentValue)
      }
    }

    return (
      <div className={cn("relative flex items-center min-w-[180px]", containerClassName)}>
        <Input
          type="text"
          value={currentValue}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "w-full h-9 text-[11px] font-medium text-foreground placeholder:text-muted-foreground/60 placeholder:font-normal",
            "bg-card/90 dark:bg-[#161c28]/90",
            "border border-black/10 dark:border-white/10 border-t-white/80 dark:border-t-white/20 rounded-xl",
            "shadow-[0_1px_2px_rgba(0,0,0,0.05),_inset_0_1px_1px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3),_inset_0_1px_1px_rgba(0,0,0,0.2)]",
            "focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:border-primary/40 transition-all",
            className
          )}
          leftIcon={<Search className="h-3.5 w-3.5" />}
          rightIcon={
            currentValue ? (
              <button
                type="button"
                onClick={handleClear}
                className="p-0.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer active:scale-95"
                title="Bersihkan Pencarian"
              >
                <X className="h-3 w-3" />
              </button>
            ) : undefined
          }
          ref={ref}
          {...props}
        />
      </div>
    )
  }
)
SearchInput.displayName = "SearchInput"

export interface NumberInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  value: number
  onChange: (val: number) => void
  min?: number
  max?: number
  step?: number
  className?: string
}

const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  ({ value, onChange, min = 1, max = 999, step = 1, className, disabled, ...props }, ref) => {
    const handleIncrement = () => {
      if (disabled) return
      const newVal = Math.min(max, value + step)
      onChange(newVal)
    }

    const handleDecrement = () => {
      if (disabled) return
      const newVal = Math.max(min, value - step)
      onChange(newVal)
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseInt(e.target.value)
      if (isNaN(val)) {
        onChange(min)
        return
      }
      const safeVal = Math.max(min, Math.min(max, val))
      onChange(safeVal)
    }

    return (
      <div className={cn("relative flex items-center w-full", className)}>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={value}
          onChange={handleInputChange}
          disabled={disabled}
          className={cn(
            "peer flex h-10 w-full rounded-xl border border-border bg-input py-2 text-base text-input-foreground shadow-inset placeholder:text-muted-foreground transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50 md:text-sm pl-4 pr-12 font-semibold",
            disabled && "opacity-50 cursor-not-allowed"
          )}
          ref={ref}
          {...props}
        />
        <div className="absolute right-1 top-1 bottom-1 flex flex-col gap-0.5 justify-center z-10">
          <button
            type="button"
            onClick={handleIncrement}
            disabled={disabled || value >= max}
            className="flex items-center justify-center w-7 h-[15px] rounded-t-md btn-3d-secondary text-muted-foreground hover:text-primary active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={handleDecrement}
            disabled={disabled || value <= min}
            className="flex items-center justify-center w-7 h-[15px] rounded-b-md btn-3d-secondary text-muted-foreground hover:text-primary active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>
      </div>
    )
  }
)
NumberInput.displayName = "NumberInput"

export { Input, SearchInput, NumberInput }
